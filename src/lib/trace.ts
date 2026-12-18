import type { TrendsFile } from "../types/trends";

export interface TraceStep {
  step: number;
  name: string;
  body: string;
  payload: unknown;
}

export function buildTrace(trends: TrendsFile): TraceStep[] {
  const hn = trends.stories.filter((story) => story.source === "Hacker News").slice(0, 3);
  const rss = trends.stories
    .filter((story) => /blog|azure/i.test(story.source) && story.source !== "Hacker News")
    .slice(0, 4);

  return [
    {
      step: 1,
      name: "Client → FastAPI Gateway",
      body: "The browser sends one request to FastAPI on Azure Container Apps. Foundry credentials stay on the API.",
      payload: {
        method: "POST",
        path: "/v1/trends/synthesize",
        body: { task: "developer-trends", response: "structured-json+bullets" },
      },
    },
    {
      step: 2,
      name: "MCP tool calls",
      body: "github.trending_repos · hf.top_models · hn.top_ai_stories · azure.updates_rss",
      payload: {
        "github.trending_repos": (trends.spotlight?.repos ?? []).slice(0, 4),
        "hf.top_models": (trends.spotlight?.models ?? []).slice(0, 4),
        "hn.top_ai_stories": hn,
        "azure.updates_rss": rss,
      },
    },
    {
      step: 3,
      name: "Microsoft Foundry synthesis",
      body: "Foundry returns structured JSON plus a few executive bullets. v1 shows a deterministic stand-in of that shape, built from the same public payloads.",
      payload: {
        model: "microsoft-foundry",
        standIn: true,
        note: trends.synthesis?.note ?? "",
        bullets: trends.synthesis?.bullets ?? [],
        momentum: trends.momentum.map((item) => ({
          id: item.id,
          score: item.score,
          metric: item.metric,
          unit: item.unit,
        })),
      },
    },
    {
      step: 4,
      name: "Response rendered",
      body: "Charts and the news list bind to that JSON. Pattern 1 skips this trip and reads public/data/trends.json from the CDN.",
      payload: {
        generatedAt: trends.generatedAt,
        stories: trends.stories.length,
        rendered: ["momentum-chart", "adoption-chart", "news-feed"],
      },
    },
  ];
}
