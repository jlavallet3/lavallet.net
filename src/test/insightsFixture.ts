import type { InsightsFile } from "../types/insights";

/** Labeled fixture for unit tests only. These numbers are not live site metrics. */
export const fixtureInsights: InsightsFile = {
  schemaVersion: 1,
  generatedAt: "2026-12-23T06:00:00.000Z",
  pipeline: {
    id: "scheduled-static-json",
    cadence: "24h",
    script: "scripts/fetch-insights.mjs",
  },
  sources: {
    applicationInsights: { ok: true, resource: "appi-lavallet-portfolio" },
    clarity: { ok: true },
  },
  periods: {
    weekly: {
      start: "2026-12-17",
      end: "2026-12-23",
      pageViews: 42,
      sessions: 18,
      visitors: 15,
      avgLoadMs: 820,
      series: [
        { date: "2026-12-17", label: "Dec 17", pageViews: 8, sessions: 3 },
        { date: "2026-12-23", label: "Dec 23", pageViews: 6, sessions: 2 },
      ],
      topPages: [
        { path: "/", views: 30 },
        { path: "/index.html", views: 12 },
      ],
      topClicks: [
        { path: "/clicks/github", clicks: 4 },
        { path: "/clicks/meal-planner/architecture", clicks: 2 },
      ],
      engagement: {
        avgScrollDepth: 61.5,
        avgEngagementSeconds: 44,
        rageClickRate: 1.2,
        deadClickRate: 0.4,
        daysCovered: 3,
      },
    },
    monthly: {
      start: "2026-11-24",
      end: "2026-12-23",
      pageViews: 80,
      sessions: 33,
      visitors: 27,
      avgLoadMs: 790,
      series: [{ date: "2026-12-01", label: "Dec 1", pageViews: 12, sessions: 5 }],
      topPages: [{ path: "/", views: 55 }],
      topClicks: [{ path: "/clicks/linkedin", clicks: 1 }],
      engagement: null,
    },
    yearly: {
      start: "2025-12-24",
      end: "2026-12-23",
      pageViews: 8,
      sessions: 4,
      visitors: 4,
      avgLoadMs: 900,
      series: [{ date: "2026-12-01", label: "Dec 1", pageViews: 8, sessions: 4 }],
      topPages: [{ path: "/", views: 8 }],
      engagement: null,
    },
  },
};

export const placeholderInsights: InsightsFile = {
  schemaVersion: 1,
  generatedAt: "1970-01-01T00:00:00.000Z",
  pipeline: {
    id: "scheduled-static-json",
    cadence: "24h",
    script: "scripts/fetch-insights.mjs",
  },
  sources: {
    applicationInsights: { ok: false, resource: "appi-lavallet-portfolio" },
    clarity: { ok: false },
  },
  periods: {},
};

export const lowTrafficInsights: InsightsFile = {
  ...fixtureInsights,
  periods: {
    weekly: { ...fixtureInsights.periods.weekly!, pageViews: 3 },
    monthly: { ...fixtureInsights.periods.monthly!, pageViews: 4 },
    yearly: { ...fixtureInsights.periods.yearly!, pageViews: 5 },
  },
};
