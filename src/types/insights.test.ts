import { describe, expect, it } from "vitest";
import { insightsConfig } from "../data/insightsConfig";
import { fixtureInsights, lowTrafficInsights, placeholderInsights } from "../test/insightsFixture";
import {
  insightPeriodHasReportableTraffic,
  isInsightsFile,
  shouldShowInsights,
  visibleInsightPeriods,
} from "./insights";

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
  it("keeps every period listed, including periods below the traffic threshold", () => {
    expect(visibleInsightPeriods(fixtureInsights, insightsConfig)).toEqual(["weekly", "monthly", "yearly"]);
    expect(insightPeriodHasReportableTraffic(fixtureInsights.periods.weekly, insightsConfig.thresholds.weekly)).toBe(true);
    expect(insightPeriodHasReportableTraffic(fixtureInsights.periods.yearly, insightsConfig.thresholds.yearly)).toBe(false);
  });

  it("keeps the section available when every period is below threshold", () => {
    expect(visibleInsightPeriods(lowTrafficInsights, insightsConfig)).toEqual(["weekly", "monthly", "yearly"]);
    expect(shouldShowInsights(lowTrafficInsights, insightsConfig)).toBe(true);
    expect(insightPeriodHasReportableTraffic(lowTrafficInsights.periods.weekly, insightsConfig.thresholds.weekly)).toBe(
      false,
    );
  });

  it("hides the whole section when the master toggle is off", () => {
    expect(shouldShowInsights(fixtureInsights, { ...insightsConfig, enabled: false })).toBe(false);
  });

  it("treats a missing snapshot as hidden", () => {
    expect(shouldShowInsights(null, insightsConfig)).toBe(false);
  });

  it("keeps a placeholder snapshot visible", () => {
    expect(isInsightsFile(placeholderInsights)).toBe(true);
    expect(shouldShowInsights(isInsightsFile(placeholderInsights) ? placeholderInsights : null, insightsConfig)).toBe(true);
  });
});
