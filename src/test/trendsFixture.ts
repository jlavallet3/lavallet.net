import type { TrendsFile } from "../types/trends";

export const validTrends: TrendsFile = {
  schemaVersion: 1,
  generatedAt: "2026-12-23T00:13:38.935Z",
  pipeline: {
    id: "scheduled-static-json",
    cadence: "12h",
    script: "scripts/fetch-trends.mjs",
  },
  warnings: [],
  sources: [{ id: "github", label: "GitHub", url: "https://github.com/explore", ok: true }],
  momentum: [
    {
      id: "dotnet",
      name: ".NET ecosystem",
      score: 63,
      metric: 21446,
      unit: "median stars",
      delta: 0,
      deltaBasis: "previous-run",
      detail: "Median stars 21,446",
    },
  ],
  adoption: {
    note: "Fixture adoption series",
    series: [
      { key: "dotnet", name: ".NET" },
      { key: "fastapi", name: "FastAPI" },
      { key: "foundry", name: "Foundry" },
      { key: "openModels", name: "Open models" },
    ],
    points: [
      {
        label: "Baseline",
        date: "2026-12-01",
        live: false,
        values: { dotnet: 40, fastapi: 30, foundry: 20, openModels: 10 },
      },
    ],
  },
  stories: [
    {
      id: "story-1",
      title: "Fixture story",
      url: "https://example.com/story",
      source: "Hacker News",
      tag: "Dev Tools",
      publishedAt: "2026-12-22T00:00:00.000Z",
      score: 12,
      detail: null,
    },
  ],
  spotlight: { repos: [], models: [] },
  modelPopularity: {
    source: "openrouter",
    windowStart: "2026-11-23",
    windowEnd: "2026-12-23",
    sourceUrl: "https://openrouter.ai/api/v1/datasets/exports/rankings-daily/latest.csv",
    models: [
      {
        id: "openai/gpt-4o",
        name: "OpenAI: GPT-4o",
        author: "openai",
        url: "https://openrouter.ai/openai/gpt-4o",
        tokens: 1000,
        share: 0.4,
      },
    ],
  },
  synthesis: {
    note: "Fixture synthesis",
    bullets: ["Fixture bullet"],
  },
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
