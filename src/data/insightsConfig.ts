import raw from "./insightsConfig.json";

export const INSIGHT_PERIODS = ["weekly", "monthly", "yearly"] as const;

export type InsightPeriodId = (typeof INSIGHT_PERIODS)[number];

export interface InsightsConfig {
  enabled: boolean;
  thresholds: Record<InsightPeriodId, number>;
}

function asThreshold(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
}

export const insightsConfig: InsightsConfig = {
  enabled: raw.enabled !== false,
  thresholds: {
    weekly: asThreshold(raw.thresholds?.weekly, 10),
    monthly: asThreshold(raw.thresholds?.monthly, 25),
    yearly: asThreshold(raw.thresholds?.yearly, 50),
  },
};
