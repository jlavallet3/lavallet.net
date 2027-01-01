/**
 * Privacy filters, query helpers, and snapshot assembly for website insights.
 * Public output is aggregate counts and averages only.
 */

import clickCatalog from "../src/data/clickCatalog.json" with { type: "json" };

export const APPINSIGHTS_RESOURCE = "appi-lavallet-portfolio";
export const CLICK_CATALOG = clickCatalog;
const CLICK_CATALOG_SET = new Set(CLICK_CATALOG);
const CLICK_CATALOG_INDEX = new Map(CLICK_CATALOG.map((path, index) => [path, index]));
const PROJECT_SLUGS = new Set(["meal-planner", "warranty-vault", "trivia-host", "sports-tracker"]);
const SECTION_IDS = new Set(["trends", "work", "platform", "about", "insights"]);
const CAROUSEL_SLIDES = new Set([
  "fortune-adoption",
  "urgency-gap",
  "agent-divide",
  "model-popularity",
  "ecosystem-momentum",
  "stack-adoption",
]);
const INSIGHT_PERIOD_IDS = new Set(["weekly", "monthly", "yearly"]);
const CERT_IDS = {
  "ai-901": "/clicks/certifications/ai-901",
  "ai-103": "/clicks/certifications/ai-103",
  "ai-500": "/clicks/certifications/ai-500",
  googleaiessentials: "/clicks/certifications/google-ai-essentials",
  pythonfordotnetdevelopers: "/clicks/certifications/python-for-dotnet-developers",
  otheritlegacycertifications: "/clicks/certifications/other-it-legacy-certifications",
};
export const CLARITY_EXPORT_URL = "https://www.clarity.ms/export-data/api/v1/project-live-insights";
export const PERIODS = {
  weekly: { days: 7, bin: "1d" },
  monthly: { days: 30, bin: "1d" },
  yearly: { days: 365, bin: "7d" },
};

const PII_KEY = /(^|_)(ip|ips|client_ip|user_id|userid|session_id|sessionid|cookie|email|auth|token)(_|$)/i;
const IPV4 = /\b(?:\d{1,3}\.){3}\d{1,3}\b/;
const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;

export function toNumber(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

export function toNullableNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = toNumber(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function stripUrlToPath(value) {
  if (typeof value !== "string") return "/";
  const trimmed = value.trim();
  if (!trimmed) return "/";

  try {
    const url = trimmed.includes("://") ? new URL(trimmed) : new URL(trimmed, "https://lavallet.net");
    const path = url.pathname || "/";
    return path.startsWith("/") ? path : `/${path}`;
  } catch {
    const withoutQuery = trimmed.split("?")[0].split("#")[0];
    if (!withoutQuery) return "/";
    if (withoutQuery.startsWith("/")) return withoutQuery;
    const slash = withoutQuery.indexOf("/");
    return slash >= 0 ? withoutQuery.slice(slash) : "/";
  }
}

export function looksLikePii(value) {
  if (typeof value !== "string") return false;
  return IPV4.test(value) || EMAIL.test(value) || value.includes("?");
}

export function assertNoPii(value, path = "root") {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => assertNoPii(entry, `${path}[${index}]`));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) {
      if (PII_KEY.test(key)) {
        throw new Error(`Refusing to write PII-like key ${path}.${key}`);
      }
      assertNoPii(entry, `${path}.${key}`);
    }
    return;
  }
  if (looksLikePii(value)) {
    throw new Error(`Refusing to write PII-like value at ${path}`);
  }
}

export function tableRows(result) {
  const table = result?.tables?.[0];
  if (!table || !Array.isArray(table.columns) || !Array.isArray(table.rows)) return [];
  const names = table.columns.map((column) => column.name);
  return table.rows.map((row) => {
    const record = {};
    names.forEach((name, index) => {
      record[name] = row[index];
    });
    return record;
  });
}

export function isoDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

export function formatDayLabel(iso) {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(date);
}

export function periodBounds(days, now = new Date()) {
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return { start: isoDate(start), end: isoDate(end) };
}

export function classicPageViewsQuery(days, bin) {
  return `
pageViews
| where timestamp >= ago(${days}d)
| summarize pageViews=count(), sessions=dcount(session_Id), visitors=dcount(user_Id) by timestamp=bin(timestamp, ${bin})
| order by timestamp asc
`.trim();
}

export function classicTotalsQuery(days) {
  return `
pageViews
| where timestamp >= ago(${days}d)
| summarize pageViews=count(), sessions=dcount(session_Id), visitors=dcount(user_Id)
`.trim();
}

export function classicTopPagesQuery(days) {
  return `
pageViews
| where timestamp >= ago(${days}d)
| extend rawUrl = tostring(url)
| extend noQuery = tostring(split(rawUrl, "?")[0])
| extend noHash = tostring(split(noQuery, "#")[0])
| extend parsed = parse_url(noHash)
| extend path = iff(isempty(tostring(parsed.Path)), "/", tostring(parsed.Path))
| summarize pageCount=count() by path
| top 8 by pageCount desc
`.trim();
}

export function classicLoadTimeQuery(days) {
  return `
browserTimings
| where timestamp >= ago(${days}d)
| summarize avgLoadMs=avg(totalDuration)
`.trim();
}

/** Workspace-based Application Insights stores telemetry in Log Analytics tables. */
export function pageViewsQuery(days, bin) {
  return `
AppPageViews
| where TimeGenerated >= ago(${days}d)
| summarize pageViews=count(), sessions=dcount(SessionId), visitors=dcount(UserId) by timestamp=bin(TimeGenerated, ${bin})
| order by timestamp asc
`.trim();
}

export function totalsQuery(days) {
  return `
AppPageViews
| where TimeGenerated >= ago(${days}d)
| summarize pageViews=count(), sessions=dcount(SessionId), visitors=dcount(UserId)
`.trim();
}

export function topPagesQuery(days) {
  return `
AppPageViews
| where TimeGenerated >= ago(${days}d)
| extend rawUrl = tostring(Url)
| extend noQuery = tostring(split(rawUrl, "?")[0])
| extend noHash = tostring(split(noQuery, "#")[0])
| extend parsed = parse_url(noHash)
| extend path = iff(isempty(tostring(parsed.Path)), "/", tostring(parsed.Path))
| summarize pageCount=count() by path
| top 8 by pageCount desc
`.trim();
}

export function loadTimeQuery(days) {
  return `
AppBrowserTimings
| where TimeGenerated >= ago(${days}d)
| summarize avgLoadMs=avg(TotalDurationMs)
`.trim();
}

/**
 * Custom events in Log Analytics use AppEvents: Name, Properties, TimeGenerated, ItemCount.
 * Do not query AppPageViews here. Click counts stay out of page-view totals.
 */
export function customEventsQuery(days) {
  return `
AppEvents
| where TimeGenerated >= ago(${days}d)
| extend eventName = tostring(Name)
| extend clickPath = tostring(Properties.clickPath)
| extend label = tostring(Properties.label)
| extend target = tostring(Properties.target)
| extend projectId = tostring(Properties.projectId)
| extend clickType = tostring(Properties.clickType)
| extend slideId = tostring(Properties.slideId)
| extend trigger = tostring(Properties.trigger)
| extend sectionId = tostring(Properties.sectionId)
| extend action = tostring(Properties.action)
| extend period = tostring(Properties.period)
| extend mode = tostring(Properties.mode)
| extend step = tostring(Properties.step)
| extend filter = tostring(Properties.filter)
| extend momentumId = tostring(Properties.momentumId)
| summarize eventCount=count() by eventName, clickPath, label, target, projectId, clickType, slideId, trigger, sectionId, action, period, mode, step, filter, momentumId
`.trim();
}

/**
 * Application Insights REST API custom events use customEvents: name, customDimensions,
 * timestamp, itemCount. This is the same classic schema family as pageViews.
 */
export function classicCustomEventsQuery(days) {
  return `
customEvents
| where timestamp >= ago(${days}d)
| extend eventName = tostring(name)
| extend clickPath = tostring(customDimensions.clickPath)
| extend label = tostring(customDimensions.label)
| extend target = tostring(customDimensions.target)
| extend projectId = tostring(customDimensions.projectId)
| extend clickType = tostring(customDimensions.clickType)
| extend slideId = tostring(customDimensions.slideId)
| extend trigger = tostring(customDimensions.trigger)
| extend sectionId = tostring(customDimensions.sectionId)
| extend action = tostring(customDimensions.action)
| extend period = tostring(customDimensions.period)
| extend mode = tostring(customDimensions.mode)
| extend step = tostring(customDimensions.step)
| extend filter = tostring(customDimensions.filter)
| extend momentumId = tostring(customDimensions.momentumId)
| summarize eventCount=count() by eventName, clickPath, label, target, projectId, clickType, slideId, trigger, sectionId, action, period, mode, step, filter, momentumId
`.trim();
}

/**
 * Application Insights REST API keeps the classic table and column names, even
 * for workspace-based resources. Direct Log Analytics queries use App* tables.
 */
export function schemaForQueryApi(api) {
  if (api === "applicationInsights") return "classic";
  if (api === "logAnalytics") return "workspace";
  throw new Error(`Unknown insights query API: ${api}`);
}

export function queriesForSchema(schema) {
  if (schema === "classic") {
    return {
      pageViewsQuery: classicPageViewsQuery,
      totalsQuery: classicTotalsQuery,
      topPagesQuery: classicTopPagesQuery,
      loadTimeQuery: classicLoadTimeQuery,
      customEventsQuery: classicCustomEventsQuery,
    };
  }
  return { pageViewsQuery, totalsQuery, topPagesQuery, loadTimeQuery, customEventsQuery };
}

export function periodTimespan(days) {
  return `P${days}D`;
}

export function generatedInsightQueries() {
  const generated = [];
  for (const schema of ["classic", "workspace"]) {
    const queries = queriesForSchema(schema);
    for (const [period, spec] of Object.entries(PERIODS)) {
      generated.push(
        { schema, period, kind: "pageViews", query: queries.pageViewsQuery(spec.days, spec.bin) },
        { schema, period, kind: "totals", query: queries.totalsQuery(spec.days) },
        { schema, period, kind: "topPages", query: queries.topPagesQuery(spec.days) },
        { schema, period, kind: "loadTime", query: queries.loadTimeQuery(spec.days) },
        { schema, period, kind: "customEvents", query: queries.customEventsQuery(spec.days) },
      );
    }
  }
  return generated;
}

export function sanitizeQueryErrorBody(body) {
  const text = String(body ?? "")
    .replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, "Bearer [redacted]")
    .replace(/eyJ[A-Za-z0-9._\-]+/g, "[redacted-token]")
    .trim();
  if (!text) return "(empty response body)";
  return text.length > 2000 ? `${text.slice(0, 2000)}…` : text;
}

export function sanitizeTopPages(rows) {
  const counts = new Map();
  for (const row of rows) {
    const path = stripUrlToPath(String(row.path ?? row.url ?? "/"));
    if (looksLikePii(path)) continue;
    counts.set(path, (counts.get(path) ?? 0) + toNumber(row.pageCount ?? row.views ?? row.pageViews ?? row.count));
  }
  return [...counts.entries()]
    .map(([path, views]) => ({ path, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 8);
}

function text(value) {
  return typeof value === "string" ? value.trim() : value == null ? "" : String(value).trim();
}

function lower(value) {
  return text(value).toLowerCase();
}

function parseTarget(value) {
  const raw = text(value);
  if (!raw) return null;
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

function isGithubProfile(target) {
  const url = parseTarget(target);
  if (!url) return false;
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  return host === "github.com" && /^\/jlavallet3\/?$/i.test(url.pathname);
}

function isLinkedInProfile(target) {
  const url = parseTarget(target);
  if (!url) return false;
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  return host === "linkedin.com" && /^\/in\/jlavallet\/?$/i.test(url.pathname);
}

function certPathFromLabel(label) {
  const key = lower(label).replace(/[^a-z0-9]+/g, "");
  return CERT_IDS[key] ?? null;
}

function projectClickPath(projectId, clickType) {
  const slug = text(projectId);
  const type = lower(clickType);
  if (!PROJECT_SLUGS.has(slug)) return null;
  if (type === "architecture" || type === "demo" || type === "repo") return `/clicks/${slug}/${type}`;
  return null;
}

function catalogPath(path) {
  const value = text(path);
  return CLICK_CATALOG_SET.has(value) ? value : null;
}

/**
 * Map a custom event onto a catalog /clicks path.
 * Historical events may lack clickPath; map those from the older name and properties when possible.
 * Automatic carousel changes, and older mixed carousel events, are ignored.
 */
export function clickPathFromEvent(row) {
  const eventName = text(row.eventName ?? row.name ?? row.Name);
  const trigger = lower(row.trigger);
  if (eventName === "trends_carousel_changed" && trigger !== "manual") return null;

  const tagged = catalogPath(row.clickPath);
  if (tagged) return tagged;

  if (eventName === "project_architecture_opened") {
    return projectClickPath(row.projectId, "architecture");
  }

  if (eventName === "section_toggled") {
    const sectionId = text(row.sectionId);
    const action = lower(row.action);
    if (SECTION_IDS.has(sectionId) && (action === "open" || action === "close")) {
      return `/clicks/sections/${sectionId}/${action}`;
    }
    return null;
  }

  if (eventName === "theme_toggled") return "/clicks/theme";

  if (eventName === "insights_period_selected") {
    const period = lower(row.period);
    return INSIGHT_PERIOD_IDS.has(period) ? `/clicks/insights/${period}` : null;
  }

  if (eventName === "trends_carousel_changed") {
    const slideId = text(row.slideId);
    return CAROUSEL_SLIDES.has(slideId) ? `/clicks/trends/carousel/${slideId}` : null;
  }

  if (eventName === "trends_carousel_autoadvance") {
    const action = lower(row.action);
    if (action === "play" || action === "pause") return `/clicks/trends/carousel/${action}`;
    return null;
  }

  if (eventName === "trends_mode_toggled") {
    const mode = lower(row.mode);
    if (mode === "scheduled" || mode === "mcp") return `/clicks/trends/mode/${mode}`;
    return null;
  }

  if (eventName === "skip_to_content_clicked") return "/clicks/skip-to-content";
  if (eventName === "nav_home_clicked") return "/clicks/nav/home";
  if (eventName === "nav_menu_toggled") {
    const action = lower(row.action);
    if (action === "open" || action === "close") return `/clicks/nav/menu/${action}`;
    return null;
  }
  if (eventName === "project_architecture_closed") return "/clicks/projects/architecture/close";
  if (eventName === "mcp_step_toggled") {
    const step = text(row.step);
    const action = lower(row.action);
    if (/^[1-4]$/.test(step) && (action === "open" || action === "close")) {
      return `/clicks/trends/mcp/step/${step}/${action}`;
    }
    return null;
  }
  if (eventName === "news_filter_selected") {
    const slug = lower(row.filter)
      .replace(/&/g, " ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return catalogPath(`/clicks/trends/news/filter/${slug || "all"}`);
  }
  if (eventName === "momentum_bar_selected") {
    return catalogPath(`/clicks/trends/momentum/${text(row.momentumId)}`);
  }

  if (eventName !== "portfolio_cta_clicked") return null;

  const clickType = lower(row.clickType);
  const projectPath = projectClickPath(row.projectId, clickType);
  if (projectPath) return projectPath;

  const label = text(row.label);
  const target = text(row.target);
  const cert = certPathFromLabel(label);
  if (cert) return cert;
  if (lower(label) === "github repo" || lower(label) === "live demo") return null;
  if (isGithubProfile(target) || ((lower(label) === "github" || lower(label).startsWith("github ·")) && !target)) {
    return "/clicks/github";
  }
  if (isLinkedInProfile(target) || (lower(label) === "linkedin" && !target)) return "/clicks/linkedin";
  if (lower(target).startsWith("mailto:") || (lower(label) === "email" && !target)) return "/clicks/email";
  if (lower(label) === "live demo" || lower(label) === "github repo") return null;
  if (lower(label) === "run live simulation" || lower(label) === "run live endpoint") return "/clicks/trends/mcp/run";
  return null;
}

export function emptyTopClicks() {
  return CLICK_CATALOG.map((path) => ({ path, clicks: 0 }));
}

export function completeTopClicks(rows) {
  const counts = new Map(CLICK_CATALOG.map((path) => [path, 0]));
  for (const row of Array.isArray(rows) ? rows : []) {
    const path = text(row?.path);
    if (!path.startsWith("/clicks/") || looksLikePii(path)) continue;
    counts.set(path, (counts.get(path) ?? 0) + toNumber(row.clicks ?? row.eventCount ?? row.count));
  }
  return [...counts.entries()]
    .map(([path, clicks]) => ({ path, clicks }))
    .sort((a, b) => {
      if (b.clicks !== a.clicks) return b.clicks - a.clicks;
      const ai = CLICK_CATALOG_INDEX.get(a.path) ?? CLICK_CATALOG.length;
      const bi = CLICK_CATALOG_INDEX.get(b.path) ?? CLICK_CATALOG.length;
      return ai - bi || a.path.localeCompare(b.path);
    });
}

export function sanitizeTopClicks(rows) {
  const counts = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const path = clickPathFromEvent(row) ?? catalogPath(row.path);
    if (!path) continue;
    counts.set(path, (counts.get(path) ?? 0) + toNumber(row.eventCount ?? row.clicks ?? row.count));
  }
  return completeTopClicks([...counts.entries()].map(([path, clicks]) => ({ path, clicks })));
}

export function seriesFromRows(rows) {
  return rows
    .map((row) => {
      const date = isoDate(row.timestamp ?? row.TimeGenerated);
      if (!date) return null;
      return {
        date,
        label: formatDayLabel(date),
        pageViews: toNumber(row.pageViews),
        sessions: toNumber(row.sessions),
      };
    })
    .filter(Boolean);
}

function metricRows(payload, names) {
  if (!Array.isArray(payload)) return [];
  const wanted = new Set(names.map((name) => name.toLowerCase()));
  const match = payload.find((entry) => wanted.has(String(entry?.metricName ?? "").toLowerCase()));
  return Array.isArray(match?.information) ? match.information : [];
}

function firstNumber(row, keys) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== "") return toNumber(row[key]);
  }
  return 0;
}

function average(values) {
  const usable = values.filter((value) => Number.isFinite(value));
  if (!usable.length) return null;
  return usable.reduce((sum, value) => sum + value, 0) / usable.length;
}

export function aggregateClarity(payload) {
  const traffic = metricRows(payload, ["Traffic"]);
  const scroll = metricRows(payload, ["ScrollDepth", "Scroll Depth"]);
  const engagement = metricRows(payload, ["EngagementTime", "Engagement Time"]);
  const rage = metricRows(payload, ["RageClickCount", "Rage Click Count"]);
  const dead = metricRows(payload, ["DeadClickCount", "Dead Click Count"]);
  const popular = metricRows(payload, ["PopularPages", "Popular Pages"]);

  const sessions = traffic.reduce((sum, row) => sum + firstNumber(row, ["totalSessionCount", "sessionsCount"]), 0);
  const pageViews = traffic.reduce(
    (sum, row) => sum + firstNumber(row, ["pagesViews", "pageViews", "totalPageViews"]),
    0,
  );

  const topPages = sanitizeTopPages(
    popular.map((row) => ({
      path: row.Url ?? row.URL ?? row.url ?? "/",
      views: firstNumber(row, ["pagesViews", "pageViews", "sessionsCount", "totalSessionCount"]),
    })),
  );

  return {
    sessions,
    pageViews,
    avgScrollDepth: average(scroll.map((row) => toNullableNumber(row.averageScrollDepth ?? row.subTotal)).filter((v) => v !== null)),
    avgEngagementSeconds: average(
      engagement.map((row) => toNullableNumber(row.averageEngagementTime ?? row.subTotal)).filter((v) => v !== null),
    ),
    rageClickRate: average(rage.map((row) => toNullableNumber(row.sessionsWithMetricPercentage)).filter((v) => v !== null)),
    deadClickRate: average(dead.map((row) => toNullableNumber(row.sessionsWithMetricPercentage)).filter((v) => v !== null)),
    topPages,
  };
}

export function mergeClarityDaily(previous, incoming, today = isoDate(new Date())) {
  const byDate = new Map();
  for (const entry of Array.isArray(previous) ? previous : []) {
    if (entry?.date) byDate.set(entry.date, entry);
  }
  if (incoming && today) {
    byDate.set(today, { date: today, ...incoming, topPages: undefined });
  }
  const cutoff = new Date(`${today}T00:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - 400);
  const cutoffIso = isoDate(cutoff);
  return [...byDate.values()]
    .filter((entry) => entry.date >= cutoffIso)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function engagementForPeriod(daily, start, end) {
  const rows = (Array.isArray(daily) ? daily : []).filter((entry) => entry.date >= start && entry.date <= end);
  if (!rows.length) return null;
  return {
    avgScrollDepth: average(rows.map((row) => row.avgScrollDepth).filter((value) => value !== null && value !== undefined)),
    avgEngagementSeconds: average(
      rows.map((row) => row.avgEngagementSeconds).filter((value) => value !== null && value !== undefined),
    ),
    rageClickRate: average(rows.map((row) => row.rageClickRate).filter((value) => value !== null && value !== undefined)),
    deadClickRate: average(rows.map((row) => row.deadClickRate).filter((value) => value !== null && value !== undefined)),
    daysCovered: rows.length,
  };
}

export function emptyPeriod(days, now = new Date()) {
  const bounds = periodBounds(days, now);
  return {
    start: bounds.start,
    end: bounds.end,
    pageViews: 0,
    sessions: 0,
    visitors: 0,
    avgLoadMs: null,
    series: [],
    topPages: [],
    topClicks: emptyTopClicks(),
    engagement: null,
  };
}

export function isPlaceholderSnapshot(file) {
  if (!file || typeof file !== "object") return true;
  if (file.placeholder === true) return true;
  return file.generatedAt === "1970-01-01T00:00:00.000Z";
}

export function hasUsablePageViewSnapshot(file) {
  if (!file || isPlaceholderSnapshot(file)) return false;
  if (file.sources?.applicationInsights?.ok !== true) return false;
  if (!file.periods || typeof file.periods !== "object") return false;
  return Object.keys(PERIODS).every((id) => {
    const period = file.periods[id];
    return period && typeof period === "object" && Number.isFinite(period.pageViews);
  });
}

function clonePeriod(period) {
  return {
    ...period,
    series: Array.isArray(period.series) ? period.series.map((point) => ({ ...point })) : [],
    topPages: Array.isArray(period.topPages) ? period.topPages.map((page) => ({ ...page })) : [],
    topClicks: completeTopClicks(period.topClicks),
    engagement: period.engagement ? { ...period.engagement } : null,
  };
}

export function assembleInsightsSnapshot({
  previous,
  now = new Date(),
  appInsightsOk,
  clarityOk,
  periods,
  clarity,
}) {
  if (!appInsightsOk && !clarityOk) {
    return {
      write: false,
      reason: "No live insights source succeeded. Leaving the public snapshot unchanged.",
    };
  }

  const nextPeriods = {};
  if (appInsightsOk) {
    Object.assign(nextPeriods, periods ?? {});
  } else if (hasUsablePageViewSnapshot(previous)) {
    for (const id of Object.keys(PERIODS)) {
      const bounds = periodBounds(PERIODS[id].days, now);
      nextPeriods[id] = { ...clonePeriod(previous.periods[id]), start: bounds.start, end: bounds.end };
    }
  } else {
    return {
      write: false,
      reason:
        "Application Insights did not return page views, and there is no previous successful page-view snapshot to keep. Leaving the public snapshot unchanged.",
    };
  }

  const clarityDaily = mergeClarityDaily(
    previous?.clarityDaily,
    clarityOk ? clarity : null,
    isoDate(now),
  );
  for (const id of Object.keys(PERIODS)) {
    if (!nextPeriods[id]) nextPeriods[id] = emptyPeriod(PERIODS[id].days, now);
    nextPeriods[id].topClicks = completeTopClicks(nextPeriods[id].topClicks);
    nextPeriods[id].engagement = engagementForPeriod(clarityDaily, nextPeriods[id].start, nextPeriods[id].end);
    if ((!nextPeriods[id].topPages || nextPeriods[id].topPages.length === 0) && clarity?.topPages?.length) {
      nextPeriods[id].topPages = clarity.topPages;
    }
  }

  return {
    write: true,
    file: buildInsightsFile({
      now,
      appInsightsOk,
      clarityOk,
      periods: nextPeriods,
      clarityDaily,
    }),
  };
}

export function buildInsightsFile({
  now = new Date(),
  appInsightsOk,
  clarityOk,
  periods,
  clarityDaily,
}) {
  const file = {
    schemaVersion: 1,
    generatedAt: now.toISOString(),
    pipeline: {
      id: "scheduled-static-json",
      cadence: "24h",
      script: "scripts/fetch-insights.mjs",
    },
    sources: {
      applicationInsights: { ok: Boolean(appInsightsOk), resource: APPINSIGHTS_RESOURCE },
      clarity: { ok: Boolean(clarityOk) },
    },
    periods,
    clarityDaily: Array.isArray(clarityDaily) ? clarityDaily : [],
  };
  assertNoPii(file);
  return file;
}
