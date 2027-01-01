import { INSIGHT_PERIODS, type InsightPeriodId, type InsightsConfig } from "../data/insightsConfig";

export interface InsightSeriesPoint {
  date: string;
  label: string;
  pageViews: number;
  sessions: number;
}

export interface InsightTopPage {
  path: string;
  views: number;
}

export interface InsightTopClick {
  path: string;
  clicks: number;
}

export interface InsightEngagement {
  avgScrollDepth: number | null;
  avgEngagementSeconds: number | null;
  rageClickRate: number | null;
  deadClickRate: number | null;
  daysCovered: number;
}

export interface InsightPeriod {
  start: string;
  end: string;
  pageViews: number;
  sessions: number;
  visitors: number;
  avgLoadMs: number | null;
  series: InsightSeriesPoint[];
  topPages: InsightTopPage[];
  topClicks?: InsightTopClick[];
  engagement: InsightEngagement | null;
}

export interface InsightsFile {
  schemaVersion: 1;
  generatedAt: string;
  pipeline: {
    id: string;
    cadence: string;
    script: string;
  };
  sources: {
    applicationInsights: { ok: boolean; resource: string };
    clarity: { ok: boolean };
  };
  periods: Partial<Record<InsightPeriodId, InsightPeriod>>;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || isFiniteNumber(value);
}

function isSeriesPoint(value: unknown): value is InsightSeriesPoint {
  if (!value || typeof value !== "object") return false;
  const point = value as Partial<InsightSeriesPoint>;
  return (
    typeof point.date === "string" &&
    typeof point.label === "string" &&
    isFiniteNumber(point.pageViews) &&
    isFiniteNumber(point.sessions)
  );
}

function isTopPage(value: unknown): value is InsightTopPage {
  if (!value || typeof value !== "object") return false;
  const page = value as Partial<InsightTopPage>;
  return typeof page.path === "string" && page.path.startsWith("/") && !page.path.includes("?") && isFiniteNumber(page.views);
}

function isTopClick(value: unknown): value is InsightTopClick {
  if (!value || typeof value !== "object") return false;
  const click = value as Partial<InsightTopClick>;
  return (
    typeof click.path === "string" &&
    click.path.startsWith("/clicks/") &&
    !click.path.includes("?") &&
    isFiniteNumber(click.clicks)
  );
}

function isEngagement(value: unknown): value is InsightEngagement | null {
  if (value === null) return true;
  if (!value || typeof value !== "object") return false;
  const engagement = value as Partial<InsightEngagement>;
  return (
    isNullableNumber(engagement.avgScrollDepth) &&
    isNullableNumber(engagement.avgEngagementSeconds) &&
    isNullableNumber(engagement.rageClickRate) &&
    isNullableNumber(engagement.deadClickRate) &&
    isFiniteNumber(engagement.daysCovered)
  );
}

function isPeriod(value: unknown): value is InsightPeriod {
  if (!value || typeof value !== "object") return false;
  const period = value as Partial<InsightPeriod>;
  return (
    typeof period.start === "string" &&
    typeof period.end === "string" &&
    isFiniteNumber(period.pageViews) &&
    isFiniteNumber(period.sessions) &&
    isFiniteNumber(period.visitors) &&
    isNullableNumber(period.avgLoadMs) &&
    Array.isArray(period.series) &&
    period.series.every(isSeriesPoint) &&
    Array.isArray(period.topPages) &&
    period.topPages.every(isTopPage) &&
    (period.topClicks === undefined || (Array.isArray(period.topClicks) && period.topClicks.every(isTopClick))) &&
    isEngagement(period.engagement)
  );
}

export function isInsightsFile(value: unknown): value is InsightsFile {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<InsightsFile>;
  if (record.schemaVersion !== 1 || typeof record.generatedAt !== "string") return false;
  if (!record.pipeline || typeof record.pipeline !== "object") return false;
  if (!record.sources || typeof record.sources !== "object") return false;
  if (!record.periods || typeof record.periods !== "object") return false;
  return INSIGHT_PERIODS.every((id) => {
    const period = record.periods?.[id];
    return period === undefined || isPeriod(period);
  });
}

export function shouldShowInsights(file: InsightsFile | null, config: InsightsConfig): boolean {
  return config.enabled && file !== null;
}

export function visibleInsightPeriods(
  file: InsightsFile | null,
  config: InsightsConfig,
): InsightPeriodId[] {
  if (!shouldShowInsights(file, config)) return [];
  return [...INSIGHT_PERIODS];
}

export function insightPeriodHasReportableTraffic(
  period: InsightPeriod | undefined,
  minimum: number,
): boolean {
  return Boolean(period && period.pageViews >= minimum);
}
