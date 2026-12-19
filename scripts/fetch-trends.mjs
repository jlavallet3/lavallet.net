#!/usr/bin/env node
/**
 * Builds public/data/trends.json from free public endpoints. No API keys.
 *
 * Sources:
 * - Hacker News Firebase API
 * - GitHub repository search (unauthenticated)
 * - Hugging Face models API (trendingScore for the momentum index)
 * - OpenRouter public rankings CSV (LLM token usage, no API key)
 * - Microsoft Foundry, Azure Blog, and .NET Blog RSS
 *
 * Adoption history: the first successful run stores a one-time baseline
 * (live: false) so the chart is readable immediately. Later runs keep that
 * baseline and upsert a single live point per UTC day.
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "data", "trends.json");
const UA = "lavallet-net-trends/1.0 (+https://lavallet.net)";

const TAG_MS = "Microsoft / Azure AI";
const TAG_MODELS = "Models & Agents";
const TAG_DEV = "Dev Tools";

const SOURCES = [
  {
    id: "hackernews",
    label: "Hacker News",
    url: "https://news.ycombinator.com/",
  },
  {
    id: "github",
    label: "GitHub",
    url: "https://github.com/explore",
  },
  {
    id: "huggingface",
    label: "Hugging Face",
    url: "https://huggingface.co/models",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    url: "https://openrouter.ai/rankings",
  },
  {
    id: "foundry-blog",
    label: "Microsoft Foundry Blog",
    url: "https://devblogs.microsoft.com/foundry/feed/",
  },
  {
    id: "azure-blog",
    label: "Azure Blog",
    url: "https://azure.microsoft.com/en-us/blog/feed/",
  },
  {
    id: "dotnet-blog",
    label: ".NET Blog",
    url: "https://devblogs.microsoft.com/dotnet/feed/",
  },
];

const ADOPTION_SERIES = [
  { key: "dotnet", name: ".NET" },
  { key: "fastapi", name: "FastAPI" },
  { key: "foundry", name: "Microsoft Foundry" },
  { key: "openModels", name: "Open models" },
];

const HN_RE =
  /\b(ai|llm|llms|gpt|chatgpt|openai|anthropic|claude|gemini|deepseek|qwen|mistral|hugging\s?face|machine learning|neural|transformer|agentic|ai agents|azure|microsoft|copilot|foundry|\.net|dotnet|c#|fastapi|pytorch|langchain|mcp|vscode)\b/i;

const warnings = [];
const sourceOk = new Set();

function warn(message) {
  warnings.push(message);
  console.warn(`warn: ${message}`);
}

async function fetchText(url, headers = {}) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": UA,
      Accept: "application/json, application/rss+xml, application/xml, text/xml, */*",
      ...headers,
    },
    redirect: "follow",
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`${response.status} ${url} ${body.slice(0, 160).replace(/\s+/g, " ")}`);
  }
  return response.text();
}

async function fetchJson(url, headers = {}) {
  const text = await fetchText(url, headers);
  return JSON.parse(text);
}

function decodeXml(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/\s+/g, " ")
    .trim();
}

function tagFor(title, source) {
  const text = `${title} ${source}`.toLowerCase();
  if (source === "Hugging Face") return TAG_MODELS;
  if (
    /(foundry|azure|microsoft|\.net|dotnet|copilot|semantic kernel|blazor|aspire|c#)/i.test(
      text,
    )
  ) {
    return TAG_MS;
  }
  if (
    /(model|llm|gpt|agent|openai|anthropic|claude|gemini|deepseek|qwen|hugging|rag|inference|pytorch)/i.test(
      text,
    )
  ) {
    return TAG_MODELS;
  }
  return TAG_DEV;
}

function hash(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function band(value, low, high) {
  if (!Number.isFinite(value) || value <= 0) return 12;
  const span = Math.log10(high) - Math.log10(low);
  const t = (Math.log10(value) - Math.log10(low)) / span;
  return clamp(Math.round(16 + t * 78), 8, 96);
}

function median(numbers) {
  if (!numbers.length) return 0;
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) return (sorted[mid - 1] + sorted[mid]) / 2;
  return sorted[mid];
}

function clip(value, max) {
  const clean = (value || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trim()}…`;
}

function isoDay(date) {
  return date.toISOString().slice(0, 10);
}

function dayLabel(date) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.toString();
  } catch {
    return null;
  }
  return null;
}

async function mapPool(items, limit, fn) {
  const out = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      try {
        out[index] = await fn(items[index], index);
      } catch {
        out[index] = null;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return out;
}

function parseRss(xml, sourceLabel) {
  const stories = [];
  const chunks = xml.split(/<item\b[^>]*>/i).slice(1);
  for (const chunk of chunks) {
    const body = chunk.split(/<\/item>/i)[0];
    const titleRaw = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const linkRaw = body.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const dateRaw =
      body.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) ||
      body.match(/<dc:date[^>]*>([\s\S]*?)<\/dc:date>/i);
    const title = titleRaw ? decodeXml(titleRaw[1]) : "";
    const url = linkRaw ? safeHttpUrl(decodeXml(linkRaw[1])) : null;
    if (!title || !url) continue;
    const published = dateRaw ? new Date(decodeXml(dateRaw[1])) : null;
    const publishedAt =
      published && !Number.isNaN(published.getTime()) ? published.toISOString() : new Date().toISOString();
    stories.push({
      id: `rss-${hash(url).toString(16)}`,
      title: clip(title, 220),
      url,
      source: sourceLabel,
      tag: tagFor(title, sourceLabel),
      publishedAt,
      score: null,
      detail: null,
    });
  }
  return stories.slice(0, 12);
}

async function loadRss(source) {
  try {
    const xml = await fetchText(source.url);
    if (!xml.includes("<item")) throw new Error("response was not an RSS feed");
    const stories = parseRss(xml, source.label);
    if (!stories.length) throw new Error("feed had no items");
    sourceOk.add(source.id);
    return stories;
  } catch (error) {
    warn(`${source.label} RSS failed: ${error instanceof Error ? error.message : "unknown error"}`);
    return [];
  }
}

async function loadHackerNews() {
  try {
    const ids = await fetchJson("https://hacker-news.firebaseio.com/v0/topstories.json");
    if (!Array.isArray(ids)) throw new Error("topstories payload was not a list");
    const items = await mapPool(ids.slice(0, 80), 12, (id) =>
      fetchJson(`https://hacker-news.firebaseio.com/v0/item/${id}.json`),
    );
    const stories = [];
    for (const item of items) {
      if (!item || item.type !== "story" || typeof item.title !== "string") continue;
      if (!HN_RE.test(item.title)) continue;
      const url =
        (typeof item.url === "string" && safeHttpUrl(item.url)) ||
        safeHttpUrl(`https://news.ycombinator.com/item?id=${item.id}`);
      if (!url) continue;
      const publishedAt = new Date((item.time || 0) * 1000).toISOString();
      stories.push({
        id: `hn-${item.id}`,
        title: clip(item.title, 220),
        url,
        source: "Hacker News",
        tag: tagFor(item.title, "Hacker News"),
        publishedAt,
        score: Number.isFinite(item.score) ? item.score : null,
        detail: Number.isFinite(item.score) ? `${item.score} points` : null,
      });
    }
    stories.sort((a, b) => (b.score || 0) - (a.score || 0));
    if (!stories.length) throw new Error("no AI-related stories in the top 80");
    sourceOk.add("hackernews");
    return stories.slice(0, 10);
  } catch (error) {
    warn(`Hacker News failed: ${error instanceof Error ? error.message : "unknown error"}`);
    return [];
  }
}

async function githubSearch(query) {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=6`;
  const json = await fetchJson(url, {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  });
  return (json.items || []).map((item) => ({
    name: item.full_name,
    url: item.html_url,
    stars: item.stargazers_count || 0,
    description: clip(item.description || "", 160),
    language: item.language || null,
    bucket: "llm",
  }));
}

async function loadGitHub() {
  const queries = [
    { bucket: "llm", q: "topic:llm stars:>15000" },
    { bucket: "fastapi", q: "topic:fastapi language:Python stars:>5000" },
    { bucket: "dotnet", q: "org:dotnet stars:>3000" },
    { bucket: "azure", q: "org:Azure stars:>800" },
  ];
  const repos = [];
  let any = false;
  for (const query of queries) {
    try {
      let found = await githubSearch(query.q);
      if (query.bucket === "fastapi") {
        const named = found.filter((repo) => /fastapi/i.test(`${repo.name} ${repo.description}`));
        if (named.length) found = named;
      }
      any = true;
      for (const repo of found) repos.push({ ...repo, bucket: query.bucket });
    } catch (error) {
      warn(
        `GitHub search (${query.bucket}) failed: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  if (any && repos.length) sourceOk.add("github");
  const seen = new Set();
  return repos.filter((repo) => {
    if (!repo.name || seen.has(repo.name)) return false;
    seen.add(repo.name);
    return true;
  });
}

function mapHfModel(model) {
  const id = model.modelId || model.id;
  if (!id || typeof id !== "string") return null;
  return {
    id,
    url: `https://huggingface.co/${id}`,
    pipeline: model.pipeline_tag || null,
    likes: Number(model.likes) || 0,
    downloads: Number(model.downloads) || 0,
    trendingScore: Math.round(model.trendingScore || 0),
    createdAt: typeof model.createdAt === "string" ? model.createdAt : null,
  };
}

async function fetchHfModels(sort, limit) {
  const models = await fetchJson(
    `https://huggingface.co/api/models?sort=${encodeURIComponent(sort)}&direction=-1&limit=${limit}`,
  );
  if (!Array.isArray(models) || !models.length) throw new Error("empty model list");
  return models.map(mapHfModel).filter(Boolean);
}

async function loadModels() {
  try {
    const models = await fetchHfModels("trendingScore", 8);
    sourceOk.add("huggingface");
    return models.slice(0, 6);
  } catch (error) {
    warn(`Hugging Face failed: ${error instanceof Error ? error.message : "unknown error"}`);
    return [];
  }
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((item) => item.some((value) => value !== ""));
}

function humanizeSlug(slug) {
  const [author, rest = slug] = slug.split("/");
  const variant = rest.includes(":") ? rest.slice(rest.indexOf(":") + 1) : "";
  const base = rest.replace(/:\w+$/, "").replace(/-\d{8}$/, "");
  const name = base
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return {
    author,
    name: variant ? `${name} (${variant})` : name,
  };
}

async function loadOpenRouterNames() {
  try {
    const payload = await fetchJson("https://openrouter.ai/api/v1/models");
    const models = Array.isArray(payload?.data) ? payload.data : [];
    const byCanonical = new Map();
    for (const model of models) {
      const canonical = model.canonical_slug;
      if (!canonical || typeof model.id !== "string" || typeof model.name !== "string") continue;
      const list = byCanonical.get(canonical) || [];
      list.push(model);
      byCanonical.set(canonical, list);
    }
    return byCanonical;
  } catch (error) {
    warn(`OpenRouter model names failed: ${error instanceof Error ? error.message : "unknown error"}`);
    return new Map();
  }
}

function resolveOpenRouterModel(slug, names) {
  const variant = slug.includes(":") ? slug.slice(slug.indexOf(":") + 1) : "";
  const base = slug.replace(/:\w+$/, "");
  const candidates = names.get(base) || [];
  const plain = candidates.find((model) => !String(model.id).includes(":"));
  const tagged = variant
    ? candidates.find((model) => String(model.id).endsWith(`:${variant}`))
    : null;
  const picked = tagged || plain || candidates[0] || null;
  const fallback = humanizeSlug(slug);
  let name = picked?.name || fallback.name;
  if (variant && !new RegExp(variant, "i").test(name)) name = `${name} (${variant})`;
  const id = tagged?.id || (variant && plain?.id ? `${plain.id}:${variant}` : picked?.id) || slug;
  return {
    id: slug,
    name,
    author: fallback.author,
    url: `https://openrouter.ai/${id}`,
  };
}

async function loadModelPopularity() {
  const manifestUrl = "https://openrouter.ai/api/v1/datasets/exports/rankings-daily/latest.manifest.json";
  try {
    const manifest = await fetchJson(manifestUrl);
    const csvUrl = manifest?.files?.csv?.url;
    const expected = manifest?.files?.csv?.sha256;
    if (!csvUrl || !expected) throw new Error("manifest missing csv url or checksum");
    const csv = await fetchText(csvUrl);
    const digest = createHash("sha256").update(csv).digest("hex");
    if (digest !== expected) throw new Error("rankings csv checksum mismatch");
    const rows = parseCsv(csv);
    const header = rows[0] || [];
    const dateIdx = header.indexOf("date");
    const slugIdx = header.indexOf("model_permaslug");
    const tokenIdx = header.indexOf("total_tokens");
    if (dateIdx < 0 || slugIdx < 0 || tokenIdx < 0) throw new Error("rankings csv missing columns");

    const totals = new Map();
    const dates = new Set();
    let windowTokens = 0;
    for (const row of rows.slice(1)) {
      const date = row[dateIdx];
      const slug = row[slugIdx];
      const tokens = Number(row[tokenIdx]);
      if (!date || !slug || !Number.isFinite(tokens) || tokens <= 0) continue;
      dates.add(date);
      windowTokens += tokens;
      if (slug === "other") continue;
      totals.set(slug, (totals.get(slug) || 0) + tokens);
    }
    if (!totals.size || !windowTokens) throw new Error("rankings csv had no model tokens");

    const names = await loadOpenRouterNames();
    const ranked = [...totals.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([slug, tokens]) => ({
        ...resolveOpenRouterModel(slug, names),
        tokens,
        share: tokens / windowTokens,
      }));
    const orderedDates = [...dates].sort();
    sourceOk.add("openrouter");
    return {
      source: "openrouter",
      windowStart: orderedDates[0],
      windowEnd: orderedDates.at(-1),
      sourceUrl: csvUrl,
      models: ranked,
    };
  } catch (error) {
    warn(`OpenRouter popularity failed: ${error instanceof Error ? error.message : "unknown error"}`);
    return null;
  }
}

function fallbackPopularity(previous) {
  const prior = previous?.modelPopularity;
  if (prior?.source === "openrouter" && Array.isArray(prior.models) && prior.models.length) return prior;
  return null;
}

function modelStories(models) {
  return models.slice(0, 4).map((model) => ({
    id: `hf-${hash(model.id).toString(16)}`,
    title: `Trending model: ${model.id}`,
    url: model.url,
    source: "Hugging Face",
    tag: TAG_MODELS,
      publishedAt:
        model.createdAt && !Number.isNaN(Date.parse(model.createdAt))
          ? new Date(model.createdAt).toISOString()
          : new Date().toISOString(),
    score: model.likes,
    detail: `${model.pipeline || "model"} · ${model.likes.toLocaleString("en-US")} likes · trend ${Math.round(model.trendingScore)}`,
  }));
}

function starsOf(repos, bucket) {
  return repos.filter((repo) => repo.bucket === bucket).map((repo) => repo.stars);
}

function pickSpotlight(repos) {
  const picked = [];
  for (const bucket of ["llm", "fastapi", "dotnet", "azure"]) {
    picked.push(...repos.filter((repo) => repo.bucket === bucket).slice(0, 2));
  }
  return picked;
}

function buildMomentum(repos, models, hnStories, foundryStories, azureStories) {
  const llmStars = median(starsOf(repos, "llm"));
  const dotnetStars = median(starsOf(repos, "dotnet"));
  const fastapiStars = median(starsOf(repos, "fastapi"));
  const azureStars = median(starsOf(repos, "azure"));
  const hnPoints = hnStories.reduce((sum, story) => sum + (story.score || 0), 0);
  const hfMean =
    models.length > 0
      ? models.reduce((sum, model) => sum + (model.trendingScore || 0), 0) / models.length
      : 0;
  const azureAiPosts = azureStories.filter((story) =>
    /(ai|foundry|copilot|agent|openai)/i.test(story.title),
  ).length;

  const top = (bucket) => repos.find((repo) => repo.bucket === bucket);
  const starDetail = (bucket, stars) => {
    const count = starsOf(repos, bucket).length;
    const lead = top(bucket);
    const word = count > 1 ? "Median stars" : "Stars";
    return `${word} ${Math.round(stars).toLocaleString("en-US")} · ${lead?.name || "GitHub"}`;
  };

  const items = [];
  if (models.length) {
    const lead = models[0];
    items.push({
      id: "open-models",
      name: "Open models",
      score: band(hfMean, 200, 5000),
      metric: Math.round(hfMean),
      unit: "mean trend score",
      detail: `Mean Hugging Face trending score ${Math.round(hfMean)} · lead ${lead.id}`,
    });
  }
  if (llmStars) {
    items.push({
      id: "llm-agents",
      name: "LLM & agent repos",
      score: band(llmStars, 8000, 600000),
      metric: Math.round(llmStars),
      unit: "median stars",
      detail: starDetail("llm", llmStars),
    });
  }
  if (dotnetStars) {
    items.push({
      id: "dotnet",
      name: ".NET ecosystem",
      score: band(dotnetStars, 3000, 80000),
      metric: Math.round(dotnetStars),
      unit: "median stars",
      detail: starDetail("dotnet", dotnetStars),
    });
  }
  if (fastapiStars) {
    items.push({
      id: "fastapi",
      name: "FastAPI & Python APIs",
      score: band(fastapiStars, 5000, 200000),
      metric: Math.round(fastapiStars),
      unit: "median stars",
      detail: starDetail("fastapi", fastapiStars),
    });
  }
  if (azureStars) {
    items.push({
      id: "azure",
      name: "Azure libraries",
      score: band(azureStars, 1000, 40000),
      metric: Math.round(azureStars),
      unit: "median stars",
      detail: starDetail("azure", azureStars),
    });
  }
  if (hnStories.length) {
    items.push({
      id: "hn-ai",
      name: "HN AI front page",
      score: band(hnPoints, 200, 8000),
      metric: hnPoints,
      unit: "front-page points",
      detail: `${hnStories.length} matching stories · ${hnPoints.toLocaleString("en-US")} points`,
    });
  }

  const foundryHeat = foundryStories.length * 10 + azureAiPosts * 8;
  return { items, foundryHeat, azureScore: items.find((item) => item.id === "azure")?.score ?? null };
}

function withDeltas(items, previous) {
  const prior = new Map((previous?.momentum || []).map((item) => [item.id, item]));
  return items.map((item) => {
    const prev = prior.get(item.id);
    if (!prev || typeof prev.score !== "number") {
      return { ...item, delta: 0, deltaBasis: "none" };
    }
    return {
      ...item,
      delta: item.score - prev.score,
      deltaBasis: "previous-run",
    };
  });
}

function adoptionValues(momentum, foundryHeat, azureScore) {
  const byId = new Map(momentum.map((item) => [item.id, item.score]));
  const dotnet = byId.get("dotnet");
  const fastapi = byId.get("fastapi");
  const openModels = byId.get("open-models");
  if (dotnet == null || fastapi == null || openModels == null) return null;
  const azure = azureScore ?? byId.get("azure") ?? dotnet;
  const foundry = clamp(Math.round(0.5 * band(Math.max(foundryHeat, 1), 8, 160) + 0.5 * azure), 8, 96);
  return { dotnet, fastapi, foundry, openModels };
}

function baselinePoints(values, today) {
  const points = [];
  for (let weeksAgo = 7; weeksAgo >= 1; weeksAgo -= 1) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - weeksAgo * 7);
    const row = {};
    for (const series of ADOPTION_SERIES) {
      const current = values[series.key];
      const startRatio = 0.62 + (hash(series.key) % 17) / 100;
      const t = (7 - weeksAgo) / 7;
      const noise = (hash(`${series.key}-${weeksAgo}`) % 9) - 4;
      row[series.key] = clamp(Math.round(current * (startRatio + (1 - startRatio) * t) + noise), 8, 100);
    }
    points.push({
      label: dayLabel(date),
      date: isoDay(date),
      live: false,
      values: row,
    });
  }
  return points;
}

function mergeAdoption(values, previous, today) {
  const priorPoints = Array.isArray(previous?.adoption?.points) ? previous.adoption.points : [];
  let seeds = priorPoints.filter((point) => point && point.live === false && point.date);
  if (!seeds.length) seeds = baselinePoints(values, today);
  const day = isoDay(today);
  const lives = priorPoints.filter((point) => point && point.live === true && point.date && point.date !== day);
  lives.push({
    label: dayLabel(today),
    date: day,
    live: true,
    values,
  });
  const points = [...seeds, ...lives.slice(-12)].sort((a, b) => a.date.localeCompare(b.date));
  return points;
}

function dedupeStories(stories) {
  const seen = new Set();
  const out = [];
  for (const story of stories) {
    const key = story.url.replace(/\/$/, "").split("?")[0].toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(story);
  }
  return out;
}

function buildBullets(momentum, stories, models, repos) {
  const ranked = [...momentum].sort((a, b) => b.score - a.score);
  const lead = ranked[0];
  const model = models[0];
  const repo = repos[0];
  const story = stories.find((item) => item.source !== "Hugging Face") || stories[0];
  const bullets = [];
  if (lead) bullets.push(`${lead.name} leads this snapshot at index ${lead.score}. ${lead.detail}.`);
  if (model) {
    bullets.push(
      `Highest Hugging Face trend in the pull: ${model.id} (${model.likes.toLocaleString("en-US")} likes, trend ${Math.round(model.trendingScore)}).`,
    );
  }
  if (repo) {
    bullets.push(
      `Heaviest public repo in the sample: ${repo.name} (${repo.stars.toLocaleString("en-US")} stars).`,
    );
  }
  if (story) bullets.push(`Latest story in the mix: “${story.title}” (${story.source}).`);
  return bullets.slice(0, 4);
}

async function readPrevious() {
  try {
    const raw = await readFile(OUT, "utf8");
    const data = JSON.parse(raw);
    if (data && data.schemaVersion === 1) return data;
  } catch {
    return null;
  }
  return null;
}

function validate(data) {
  if (data.schemaVersion !== 1) throw new Error("schemaVersion");
  if (!data.generatedAt || Number.isNaN(Date.parse(data.generatedAt))) throw new Error("generatedAt");
  if (!Array.isArray(data.momentum) || data.momentum.length < 4) throw new Error("momentum");
  if (!Array.isArray(data.adoption?.points) || data.adoption.points.length < 4) throw new Error("adoption");
  if (!Array.isArray(data.stories) || data.stories.length < 5) throw new Error("stories");
  if (data.modelPopularity?.source !== "openrouter" || !Array.isArray(data.modelPopularity?.models) || data.modelPopularity.models.length < 1) {
    throw new Error("modelPopularity");
  }
  for (const model of data.modelPopularity.models) {
    if (!model.id || !model.name || !Number.isFinite(model.tokens) || model.tokens <= 0) {
      throw new Error("modelPopularity shape");
    }
  }
  for (const story of data.stories) {
    if (!story.title || !story.url || !story.tag || !story.publishedAt) throw new Error("story shape");
  }
  const live = data.adoption.points.filter((point) => point.live);
  if (!live.length) throw new Error("missing live adoption point");
}

async function main() {
  const previous = await readPrevious();
  const [hnStories, repos, models, popularity, foundryStories, azureStories, dotnetStories] = await Promise.all([
    loadHackerNews(),
    loadGitHub(),
    loadModels(),
    loadModelPopularity(),
    loadRss(SOURCES.find((source) => source.id === "foundry-blog")),
    loadRss(SOURCES.find((source) => source.id === "azure-blog")),
    loadRss(SOURCES.find((source) => source.id === "dotnet-blog")),
  ]);

  let stories = dedupeStories([
    ...hnStories.slice(0, 8),
    ...foundryStories.slice(0, 4),
    ...azureStories.slice(0, 4),
    ...dotnetStories.slice(0, 4),
    ...modelStories(models).slice(0, 3),
  ]);
  stories.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  stories = stories.slice(0, 18);

  if (stories.length < 5 && previous?.stories?.length >= 5) {
    warn("Reused the previous story list because this run collected too few items.");
    stories = previous.stories;
  }

  const built = buildMomentum(repos, models, hnStories, foundryStories, azureStories);
  let momentum = withDeltas(built.items, previous);
  if (momentum.length < 4 && previous?.momentum?.length >= 4) {
    warn("Reused the previous momentum index because this run was short on signals.");
    momentum = previous.momentum;
  }

  const today = new Date();
  let values = adoptionValues(momentum, built.foundryHeat, built.azureScore);
  if (!values && previous?.adoption?.points?.length) {
    const lastLive = [...previous.adoption.points].reverse().find((point) => point.live) || previous.adoption.points.at(-1);
    values = lastLive?.values || null;
    if (values) warn("Reused the previous adoption values because a series was missing.");
  }

  if (!values || momentum.length < 4 || stories.length < 5) {
    console.error("Refusing to write trends.json — not enough valid public data and no prior snapshot.");
    process.exit(1);
  }

  const spotlightRepos = (repos.length ? pickSpotlight(repos) : previous?.spotlight?.repos || []).slice(0, 8);
  const spotlightModels = (models.length ? models : previous?.spotlight?.models || [])
    .slice(0, 6)
    .map(({ createdAt: _createdAt, ...model }) => model);

  let modelPopularity = popularity;
  if (!modelPopularity) {
    modelPopularity = fallbackPopularity(previous);
    if (modelPopularity) warn("Reused the previous OpenRouter popularity snapshot.");
  }
  if (!modelPopularity?.models?.length) {
    console.error("Refusing to write trends.json — OpenRouter popularity data is missing and no fallback exists.");
    process.exit(1);
  }

  const data = {
    schemaVersion: 1,
    generatedAt: today.toISOString(),
    pipeline: {
      id: "scheduled-static-json",
      cadence: "12h",
      script: "scripts/fetch-trends.mjs",
    },
    warnings,
    sources: SOURCES.map((source) => ({
      id: source.id,
      label: source.label,
      url: source.url,
      ok: sourceOk.has(source.id),
    })),
    momentum,
    adoption: {
      note: "Index 0–100 from public GitHub stars, Hugging Face trending scores, Hacker News points, and Microsoft blog volume. Points with live:false are a one-time baseline so the chart is readable before the scheduled job has history. Each run adds or replaces the UTC day's live point and does not rewrite the baseline.",
      series: ADOPTION_SERIES,
      points: mergeAdoption(values, previous, today),
    },
    stories,
    spotlight: {
      repos: spotlightRepos,
      models: spotlightModels,
    },
    modelPopularity,
    synthesis: {
      note: "Deterministic stand-in produced by scripts/fetch-trends.mjs from the public payloads. Pattern 2 replaces this step with a Microsoft Foundry response of the same shape.",
      bullets: buildBullets(momentum, stories, spotlightModels, spotlightRepos),
    },
  };

  validate(data);
  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  console.log(
    `Wrote ${path.relative(ROOT, OUT)} stories=${data.stories.length} momentum=${data.momentum.length} models=${data.modelPopularity.models.length} warnings=${warnings.length}`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
