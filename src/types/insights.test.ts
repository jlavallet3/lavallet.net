import { describe, expect, it } from "vitest";
import placeholder from "../../public/data/insights.json";
import { insightsConfig } from "../data/insightsConfig";
import { fixtureInsights, lowTrafficInsights } from "../test/insightsFixture";
import { isInsightsFile, shouldShowInsights, visibleInsightPeriods } from "./insights";

describe("isInsightsFile", () => {
  it("accepts a complete schemaVersion 1 document", () => {
    expect(isInsightsFile(fixtureInsights)).toBe(true);
  });

  it("rejects missing, malformed, and unsafe payloads", () => {
    expect(isInsightsFile(null)).toBe(false);
    expect(isInsightsFile({})).toBe(false);
    expect(isInsightsFile({ ...fixtureInsights, schemaVersion: 2 })).toBe(false);
    expect(
      isInsightsFile({
        ...fixtureInsights,
        periods: {
          weekly: {
            ...fixtureInsights.periods.weekly,
            topPages: [{ path: "/?email=a@b.c", views: 1 }],
          },
        },
      }),
    ).toBe(false);
  });
});

describe("visibleInsightPeriods", () => {
  it("hides periods below the configured page-view thresholds", () => {
    expect(visibleInsightPeriods(fixtureInsights, insightsConfig)).toEqual(["weekly", "monthly"]);
  });

  it("hides the whole section when every period is below threshold", () => {
    expect(visibleInsightPeriods(lowTrafficInsights, insightsConfig)).toEqual([]);
    expect(shouldShowInsights(lowTrafficInsights, insightsConfig)).toBe(false);
  });

  it("hides the whole section when the master toggle is off", () => {
    expect(shouldShowInsights(fixtureInsights, { ...insightsConfig, enabled: false })).toBe(false);
  });

  it("treats a missing snapshot as hidden", () => {
    expect(shouldShowInsights(null, insightsConfig)).toBe(false);
  });

  it("keeps the committed placeholder snapshot hidden", () => {
    expect(isInsightsFile(placeholder)).toBe(true);
    expect(shouldShowInsights(isInsightsFile(placeholder) ? placeholder : null, insightsConfig)).toBe(false);
  });
});
