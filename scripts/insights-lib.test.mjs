import { describe, expect, it } from "vitest";
import {
  aggregateClarity,
  assembleInsightsSnapshot,
  assertNoPii,
  classicCustomEventsQuery,
  classicLoadTimeQuery,
  classicPageViewsQuery,
  classicTopPagesQuery,
  clickPathFromEvent,
  CLICK_CATALOG,
  completeTopClicks,
  customEventsQuery,
  generatedInsightQueries,
  hasUsablePageViewSnapshot,
  loadTimeQuery,
  pageViewsQuery,
  periodTimespan,
  sanitizeQueryErrorBody,
  sanitizeTopClicks,
  sanitizeTopPages,
  schemaForQueryApi,
  stripUrlToPath,
  topPagesQuery,
  totalsQuery,
} from "./insights-lib.mjs";

const placeholder = {
  schemaVersion: 1,
  generatedAt: "1970-01-01T00:00:00.000Z",
  placeholder: true,
  sources: {
    applicationInsights: { ok: false, resource: "appi-lavallet-portfolio" },
    clarity: { ok: false },
  },
  periods: {},
  clarityDaily: [],
};

const failedZeroSnapshot = {
  schemaVersion: 1,
  generatedAt: "2026-12-23T05:13:10.168Z",
  sources: {
    applicationInsights: { ok: false, resource: "appi-lavallet-portfolio" },
    clarity: { ok: true },
  },
  periods: {
    weekly: { start: "2026-12-17", end: "2026-12-23", pageViews: 0, sessions: 0, visitors: 0, avgLoadMs: null, series: [], topPages: [], engagement: null },
    monthly: { start: "2026-11-24", end: "2026-12-23", pageViews: 0, sessions: 0, visitors: 0, avgLoadMs: null, series: [], topPages: [], engagement: null },
    yearly: { start: "2025-12-24", end: "2026-12-23", pageViews: 0, sessions: 0, visitors: 0, avgLoadMs: null, series: [], topPages: [], engagement: null },
  },
  clarityDaily: [],
};

const goodSnapshot = {
  schemaVersion: 1,
  generatedAt: "2026-12-22T06:00:00.000Z",
  sources: {
    applicationInsights: { ok: true, resource: "appi-lavallet-portfolio" },
    clarity: { ok: true },
  },
  periods: {
    weekly: {
      start: "2026-12-16",
      end: "2026-12-22",
      pageViews: 42,
      sessions: 18,
      visitors: 15,
      avgLoadMs: 800,
      series: [{ date: "2026-12-22", label: "Dec 22", pageViews: 12, sessions: 4 }],
      topPages: [{ path: "/", views: 42 }],
      engagement: null,
    },
    monthly: {
      start: "2026-11-23",
      end: "2026-12-22",
      pageViews: 80,
      sessions: 30,
      visitors: 24,
      avgLoadMs: 790,
      series: [],
      topPages: [{ path: "/", views: 80 }],
      engagement: null,
    },
    yearly: {
      start: "2025-12-23",
      end: "2026-12-22",
      pageViews: 120,
      sessions: 50,
      visitors: 40,
      avgLoadMs: 810,
      series: [],
      topPages: [{ path: "/", views: 120 }],
      engagement: null,
    },
  },
  clarityDaily: [
    {
      date: "2026-12-22",
      sessions: 8,
      pageViews: 12,
      avgScrollDepth: 70,
      avgEngagementSeconds: 30,
      rageClickRate: 0,
      deadClickRate: 0,
    },
  ],
};

describe("insights privacy filters", () => {
  it("strips query strings and fragments from page URLs", () => {
    expect(stripUrlToPath("https://lavallet.net/work?utm_source=newsletter#about")).toBe("/work");
    expect(stripUrlToPath("/?session=abc")).toBe("/");
  });

  it("aggregates top pages by sanitized path", () => {
    expect(
      sanitizeTopPages([
        { path: "https://lavallet.net/?ref=mail", views: 2 },
        { path: "/", views: 3 },
        { path: "/index.html?x=1", views: 1 },
      ]),
    ).toEqual([
      { path: "/", views: 5 },
      { path: "/index.html", views: 1 },
    ]);
  });

  it("reads the pageCount query alias and still writes the public views field", () => {
    expect(
      sanitizeTopPages([
        { path: "/", pageCount: 4 },
        { path: "/index.html", pageCount: 1 },
      ]),
    ).toEqual([
      { path: "/", views: 4 },
      { path: "/index.html", views: 1 },
    ]);
  });

  it("drops Clarity URL rows to path-only popular pages", () => {
    const summary = aggregateClarity([
      {
        metricName: "PopularPages",
        information: [{ Url: "https://lavallet.net/?utm_campaign=spring", pagesViews: "4" }],
      },
    ]);
    expect(summary.topPages).toEqual([{ path: "/", views: 4 }]);
  });

  it("refuses snapshots that still contain PII-like keys or values", () => {
    expect(() => assertNoPii({ client_IP: "1.2.3.4" })).toThrow(/PII-like key/);
    expect(() => assertNoPii({ path: "/search?q=jack" })).toThrow(/PII-like value/);
    expect(() => assertNoPii({ pageViews: 12, path: "/" })).not.toThrow();
  });
});

describe("workspace Application Insights queries", () => {
  it("uses Log Analytics table and column names for the workspace-based resource", () => {
    expect(pageViewsQuery(7, "1d")).toContain("AppPageViews");
    expect(pageViewsQuery(7, "1d")).toContain("TimeGenerated");
    expect(pageViewsQuery(7, "1d")).toContain("SessionId");
    expect(pageViewsQuery(7, "1d")).toContain("UserId");
    expect(pageViewsQuery(7, "1d")).not.toContain("session_Id");
    expect(totalsQuery(30)).toContain("AppPageViews");
    expect(classicPageViewsQuery(7, "1d")).toContain("pageViews");
    expect(classicPageViewsQuery(7, "1d")).toContain("session_Id");
    expect(classicLoadTimeQuery(7)).toContain("browserTimings");
    expect(classicLoadTimeQuery(7)).toContain("totalDuration");
    expect(classicLoadTimeQuery(7)).not.toContain("AppBrowserTimings");
    expect(loadTimeQuery(7)).toContain("AppBrowserTimings");
    expect(loadTimeQuery(7)).toContain("TotalDurationMs");
    expect(loadTimeQuery(7)).not.toContain("browserTimings");
    expect(schemaForQueryApi("applicationInsights")).toBe("classic");
    expect(schemaForQueryApi("logAnalytics")).toBe("workspace");
    expect(periodTimespan(7)).toBe("P7D");
    expect(periodTimespan(365)).toBe("P365D");
  });

  it("does not use the KQL keyword views as a column name or alias", () => {
    const generated = generatedInsightQueries();
    expect(generated.length).toBeGreaterThan(0);
    for (const entry of generated) {
      expect(entry.query, `${entry.schema} ${entry.period} ${entry.kind}`).not.toMatch(/\bviews\b/);
    }
    expect(classicTopPagesQuery(7)).toContain("pageCount=count()");
    expect(topPagesQuery(7)).toContain("pageCount=count()");
    expect(classicTopPagesQuery(7)).toContain("top 8 by pageCount desc");
    expect(topPagesQuery(7)).toContain("top 8 by pageCount desc");
  });

  it("queries custom events with the schema that matches each API", () => {
    expect(customEventsQuery(7)).toContain("AppEvents");
    expect(customEventsQuery(7)).toContain("TimeGenerated");
    expect(customEventsQuery(7)).toContain("Properties.clickPath");
    expect(customEventsQuery(7)).toContain("tostring(Name)");
    expect(customEventsQuery(7)).not.toContain("customEvents");
    expect(customEventsQuery(7)).not.toContain("customDimensions");
    expect(customEventsQuery(7)).not.toContain("AppPageViews");
    expect(classicCustomEventsQuery(7)).toContain("customEvents");
    expect(classicCustomEventsQuery(7)).toContain("timestamp");
    expect(classicCustomEventsQuery(7)).toContain("customDimensions.clickPath");
    expect(classicCustomEventsQuery(7)).toContain("tostring(name)");
    expect(classicCustomEventsQuery(7)).not.toContain("AppEvents");
    expect(classicCustomEventsQuery(7)).not.toContain("Properties");
    expect(classicCustomEventsQuery(30)).not.toContain("pageViews");
  });
});

describe("top click mapping", () => {
  it("maps grouped destinations and project click types onto catalog paths", () => {
    expect(
      clickPathFromEvent({
        eventName: "portfolio_cta_clicked",
        label: "GitHub · jlavallet3",
        target: "https://github.com/jlavallet3",
      }),
    ).toBe("/clicks/github");
    expect(
      clickPathFromEvent({
        eventName: "portfolio_cta_clicked",
        label: "GitHub",
        target: "https://github.com/jlavallet3",
      }),
    ).toBe("/clicks/github");
    expect(
      clickPathFromEvent({
        eventName: "portfolio_cta_clicked",
        label: "LinkedIn",
        target: "https://www.linkedin.com/in/jlavallet/",
      }),
    ).toBe("/clicks/linkedin");
    expect(
      clickPathFromEvent({
        eventName: "portfolio_cta_clicked",
        label: "google-ai-essentials",
        target:
          "https://www.coursera.org/account/accomplishments/specialization/8YTCCMMZABD2?utm_source=link&utm_medium=certificate&utm_content=cert_image&utm_campaign=sharing_cta&utm_product=s12n",
      }),
    ).toBe("/clicks/certifications/google-ai-essentials");
    expect(
      clickPathFromEvent({
        eventName: "portfolio_cta_clicked",
        label: "python-for-dotnet-developers",
        target: "https://training.talkpython.fm/certificates/shared/6a624d2a342a2a29da8a2504",
      }),
    ).toBe("/clicks/certifications/python-for-dotnet-developers");
    expect(
      clickPathFromEvent({
        eventName: "portfolio_cta_clicked",
        label: "other-it-legacy-certifications",
        target: "https://www.linkedin.com/in/jlavallet/details/certifications/",
      }),
    ).toBe("/clicks/certifications/other-it-legacy-certifications");
    expect(clickPathFromEvent({ eventName: "project_architecture_opened", projectId: "meal-planner" })).toBe(
      "/clicks/meal-planner/architecture",
    );
    expect(
      clickPathFromEvent({
        eventName: "portfolio_cta_clicked",
        label: "Live Demo",
        projectId: "trivia-host",
        clickType: "demo",
      }),
    ).toBe("/clicks/trivia-host/demo");
    expect(
      clickPathFromEvent({
        eventName: "portfolio_cta_clicked",
        label: "GitHub",
        target: "https://github.com/explore",
      }),
    ).toBeNull();
  });

  it("ignores automatic carousel changes and older mixed carousel events", () => {
    expect(
      clickPathFromEvent({
        eventName: "trends_carousel_changed",
        slideId: "urgency-gap",
        trigger: "automatic",
      }),
    ).toBeNull();
    expect(
      clickPathFromEvent({
        eventName: "trends_carousel_changed",
        slideId: "urgency-gap",
      }),
    ).toBeNull();
    expect(
      clickPathFromEvent({
        eventName: "trends_carousel_changed",
        slideId: "urgency-gap",
        trigger: "manual",
        clickPath: "/clicks/trends/carousel/urgency-gap",
      }),
    ).toBe("/clicks/trends/carousel/urgency-gap");
  });

  it("keeps click counts out of page views and fills catalog actions with zero", () => {
    const pages = sanitizeTopPages([{ path: "/", pageCount: 12 }]);
    const clicks = sanitizeTopClicks([
      {
        eventName: "portfolio_cta_clicked",
        label: "GitHub",
        target: "https://github.com/jlavallet3",
        eventCount: 5,
      },
      {
        eventName: "trends_carousel_changed",
        slideId: "fortune-adoption",
        trigger: "automatic",
        eventCount: 40,
      },
    ]);
    expect(pages).toEqual([{ path: "/", views: 12 }]);
    expect(clicks.find((row) => row.path === "/clicks/github")?.clicks).toBe(5);
    expect(clicks.find((row) => row.path === "/clicks/trends/carousel/fortune-adoption")?.clicks).toBe(0);
    expect(clicks.find((row) => row.path === "/clicks/meal-planner/demo")?.clicks).toBe(0);
    expect(clicks.find((row) => row.path === "/clicks/sports-tracker/repo")?.clicks).toBe(0);
    expect(clicks).toHaveLength(CLICK_CATALOG.length);
    expect(completeTopClicks([{ path: "/clicks/theme", clicks: 2 }]).map((row) => row.path)).toEqual(
      expect.arrayContaining(CLICK_CATALOG),
    );
    const ranked = completeTopClicks([
      { path: "/clicks/theme", clicks: 2 },
      { path: "/clicks/github", clicks: 2 },
    ]);
    expect(ranked[0].path).toBe("/clicks/github");
    expect(ranked[1].path).toBe("/clicks/theme");
  });
});

describe("query error redaction", () => {
  it("redacts tokens from query error bodies", () => {
    expect(sanitizeQueryErrorBody('{"error":"nope"}')).toBe('{"error":"nope"}');
    expect(sanitizeQueryErrorBody("Authorization: Bearer abc.def.ghi")).toContain("[redacted]");
    expect(sanitizeQueryErrorBody("")).toBe("(empty response body)");
  });
});

describe("snapshot fallback when Application Insights fails", () => {
  const now = new Date("2026-12-23T06:00:00.000Z");
  const clarity = {
    sessions: 12,
    pageViews: 0,
    avgScrollDepth: 81.31,
    avgEngagementSeconds: null,
    rageClickRate: 0,
    deadClickRate: 0,
    topPages: [{ path: "/", views: 0 }],
  };

  it("does not treat a placeholder or a failed zeroed snapshot as last-good page views", () => {
    expect(hasUsablePageViewSnapshot(placeholder)).toBe(false);
    expect(hasUsablePageViewSnapshot(failedZeroSnapshot)).toBe(false);
    expect(hasUsablePageViewSnapshot(goodSnapshot)).toBe(true);
  });

  it("leaves the file unchanged when Clarity succeeds but there is no last-good page-view snapshot", () => {
    const fromPlaceholder = assembleInsightsSnapshot({
      previous: placeholder,
      now,
      appInsightsOk: false,
      clarityOk: true,
      periods: {},
      clarity,
    });
    expect(fromPlaceholder.write).toBe(false);

    const fromZeroed = assembleInsightsSnapshot({
      previous: failedZeroSnapshot,
      now,
      appInsightsOk: false,
      clarityOk: true,
      periods: {},
      clarity,
    });
    expect(fromZeroed.write).toBe(false);
  });

  it("keeps last-good page views and still records new Clarity data", () => {
    const assembled = assembleInsightsSnapshot({
      previous: goodSnapshot,
      now,
      appInsightsOk: false,
      clarityOk: true,
      periods: {},
      clarity,
    });
    expect(assembled.write).toBe(true);
    expect(assembled.file.periods.weekly.pageViews).toBe(42);
    expect(assembled.file.periods.monthly.pageViews).toBe(80);
    expect(assembled.file.sources.applicationInsights.ok).toBe(false);
    expect(assembled.file.sources.clarity.ok).toBe(true);
    expect(assembled.file.clarityDaily.some((entry) => entry.date === "2026-12-23" && entry.sessions === 12)).toBe(true);
    expect(assembled.file.periods.weekly.start).toBe("2026-12-17");
    expect(assembled.file.periods.weekly.end).toBe("2026-12-23");
    expect(assembled.file.periods.weekly.engagement?.daysCovered).toBe(2);
    expect(assembled.file.periods.weekly.engagement?.avgScrollDepth).toBeCloseTo((70 + 81.31) / 2);
  });
});
