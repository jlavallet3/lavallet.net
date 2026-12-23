import { describe, expect, it } from "vitest";
import {
  aggregateClarity,
  assertNoPii,
  sanitizeTopPages,
  stripUrlToPath,
} from "./insights-lib.mjs";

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
