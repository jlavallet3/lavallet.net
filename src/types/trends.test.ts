import { describe, expect, it } from "vitest";
import { validTrends } from "../test/trendsFixture";
import { isTrendsFile, llmUsageModels } from "./trends";

describe("isTrendsFile", () => {
  it("accepts a complete schemaVersion 1 document", () => {
    expect(isTrendsFile(validTrends)).toBe(true);
  });

  it("rejects missing, non-object, and malformed payloads", () => {
    expect(isTrendsFile(null)).toBe(false);
    expect(isTrendsFile(undefined)).toBe(false);
    expect(isTrendsFile("trends")).toBe(false);
    expect(isTrendsFile({})).toBe(false);
    expect(isTrendsFile({ ...validTrends, schemaVersion: 2 })).toBe(false);
    expect(isTrendsFile({ ...validTrends, generatedAt: 1 })).toBe(false);
    expect(isTrendsFile({ ...validTrends, momentum: null })).toBe(false);
    expect(isTrendsFile({ ...validTrends, stories: "nope" })).toBe(false);
    expect(isTrendsFile({ ...validTrends, adoption: { series: [], points: [] } })).toBe(false);
    expect(
      isTrendsFile({
        ...validTrends,
        adoption: { ...validTrends.adoption, points: [] },
      }),
    ).toBe(false);
  });
});

describe("llmUsageModels", () => {
  it("returns OpenRouter models when the popularity block is present", () => {
    expect(llmUsageModels(validTrends)).toHaveLength(1);
  });

  it("falls back to an empty list when popularity data is missing", () => {
    const { modelPopularity: _ignored, ...withoutPopularity } = validTrends;
    expect(llmUsageModels(withoutPopularity)).toEqual([]);
    expect(
      llmUsageModels({
        ...validTrends,
        modelPopularity: { ...validTrends.modelPopularity!, models: [] },
      }),
    ).toEqual([]);
  });
});
