export const STORY_TAGS = ["Microsoft / Azure AI", "Models & Agents", "Dev Tools"] as const;

export type StoryTag = (typeof STORY_TAGS)[number];

export interface TrendStory {
  id: string;
  title: string;
  url: string;
  source: string;
  tag: StoryTag;
  publishedAt: string;
  score: number | null;
  detail: string | null;
}

export interface MomentumItem {
  id: string;
  name: string;
  score: number;
  metric: number;
  unit: string;
  delta: number;
  deltaBasis: "previous-run" | "none";
  detail: string;
}

export interface AdoptionValues {
  dotnet: number;
  fastapi: number;
  foundry: number;
  openModels: number;
}

export interface AdoptionPoint {
  label: string;
  date: string;
  live: boolean;
  values: AdoptionValues;
}

export interface RepoSignal {
  name: string;
  url: string;
  stars: number;
  description: string;
  language: string | null;
  bucket: "llm" | "fastapi" | "dotnet" | "azure";
}

export interface ModelSignal {
  id: string;
  url: string;
  pipeline: string | null;
  likes: number;
  downloads: number;
  trendingScore: number;
}

export interface LlmUsageSignal {
  id: string;
  name: string;
  author: string;
  url: string;
  tokens: number;
  share: number;
}

export interface ModelPopularity {
  source: "openrouter";
  windowStart: string;
  windowEnd: string;
  sourceUrl: string;
  models: LlmUsageSignal[];
}

export interface TrendsFile {
  schemaVersion: 1;
  generatedAt: string;
  pipeline: {
    id: string;
    cadence: string;
    script: string;
  };
  warnings: string[];
  sources: { id: string; label: string; url: string; ok: boolean }[];
  momentum: MomentumItem[];
  adoption: {
    note: string;
    series: { key: keyof AdoptionValues; name: string }[];
    points: AdoptionPoint[];
  };
  stories: TrendStory[];
  spotlight: {
    repos: RepoSignal[];
    models: ModelSignal[];
  };
  modelPopularity?: ModelPopularity;
  synthesis: {
    note: string;
    bullets: string[];
  };
}

export function isTrendsFile(value: unknown): value is TrendsFile {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<TrendsFile>;
  return (
    record.schemaVersion === 1 &&
    typeof record.generatedAt === "string" &&
    Array.isArray(record.momentum) &&
    Array.isArray(record.stories) &&
    !!record.adoption &&
    Array.isArray(record.adoption.points) &&
    record.adoption.points.length > 0 &&
    Array.isArray(record.adoption.series)
  );
}

export function llmUsageModels(trends: TrendsFile): LlmUsageSignal[] {
  if (trends.modelPopularity?.source === "openrouter" && trends.modelPopularity.models?.length) {
    return trends.modelPopularity.models;
  }
  return [];
}
