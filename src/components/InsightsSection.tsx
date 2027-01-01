import { useEffect, useMemo, useState } from "react";
import { completeTopClicks, shouldShowTopPages } from "../data/clickCatalog";
import { insightsConfig, type InsightPeriodId } from "../data/insightsConfig";
import { trackClick } from "../lib/analytics";
import { formatCount, formatTimestamp } from "../lib/format";
import { useTheme } from "../theme/ThemeProvider";
import {
  type InsightPeriod,
  type InsightsFile,
  insightPeriodHasReportableTraffic,
  visibleInsightPeriods,
} from "../types/insights";
import { InsightsTopClicksChart, InsightsTopPagesChart, InsightsTrafficChart } from "./InsightsCharts";
import { SectionHeadingBar, SectionPanel, useSectionCollapse } from "./SectionCollapse";

const PERIOD_COPY: Record<InsightPeriodId, { label: string; note: string }> = {
  weekly: { label: "Weekly", note: "Last 7 days" },
  monthly: { label: "Monthly", note: "Last 30 days" },
  yearly: { label: "Yearly", note: "Last 365 days" },
};

function formatLoad(ms: number | null): string {
  if (ms === null) return "—";
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)} s`;
  return `${Math.round(ms)} ms`;
}

function formatMetric(value: number | null, suffix = ""): string {
  if (value === null) return "—";
  return `${value.toFixed(1)}${suffix}`;
}

export function InsightsSection({ insights }: { insights: InsightsFile | null }) {
  const periods = useMemo(() => visibleInsightPeriods(insights, insightsConfig), [insights]);
  const { expanded } = useSectionCollapse("insights");
  const { theme } = useTheme();
  const [periodId, setPeriodId] = useState<InsightPeriodId | null>(periods[0] ?? null);

  useEffect(() => {
    if (!periods.length) {
      setPeriodId(null);
      return;
    }
    if (!periodId || !periods.includes(periodId)) setPeriodId(periods[0]);
  }, [periodId, periods]);

  if (!insights || !periods.length || !periodId) return null;

  const snapshot = insights.periods[periodId];
  const reportable = insightPeriodHasReportableTraffic(snapshot, insightsConfig.thresholds[periodId]);
  const period = reportable && snapshot ? snapshot : emptyInsightPeriod(snapshot);

  return (
    <section
      id="insights"
      className={`border-t border-line${expanded ? "" : " is-collapsed"}`}
      aria-labelledby="insights-heading"
    >
      <div className={`section-shell mx-auto max-w-6xl px-5 ${expanded ? "" : "is-collapsed"}`}>
        <SectionHeadingBar sectionId="insights" kicker="04 — Insights" title="Website Insights" updated />
        <SectionPanel sectionId="insights">
          <p className="mt-4 max-w-2xl text-muted">
            Aggregated, privacy-safe counts from Application Insights and Microsoft Clarity. No IP addresses, user
            ids, session replays, or URLs with query strings.
          </p>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-faint">
            Last updated {formatTimestamp(insights.generatedAt)}
          </p>

          <div className="seg mt-8" role="tablist" aria-label="Insights period">
            {periods.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`insights-tab-${id}`}
                aria-selected={periodId === id}
                aria-controls="insights-period-panel"
                className={periodId === id ? "is-active" : ""}
                onClick={() => {
                  trackClick(`/clicks/insights/${id}`, "insights_period_selected", { period: id });
                  setPeriodId(id);
                }}
              >
                <span className="seg-title">{PERIOD_COPY[id].label}</span>
                <span className="seg-note">{PERIOD_COPY[id].note}</span>
              </button>
            ))}
          </div>

          <div id="insights-period-panel" role="tabpanel" aria-labelledby={`insights-tab-${periodId}`} className="mt-6">
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Page views" value={formatCount(period.pageViews)} />
              <Stat label="Sessions" value={formatCount(period.sessions)} />
              <Stat label="Visitors" value={formatCount(period.visitors)} />
              <Stat label="Avg load time" value={formatLoad(period.avgLoadMs)} />
            </dl>

            {reportable ? (
              <>
                <div className={`mt-8 grid gap-6 ${shouldShowTopPages(period.topPages) ? "lg:grid-cols-2" : ""}`}>
                  <div className="panel p-4 md:p-5">
                    <h3 className="font-display text-xl font-semibold tracking-tight">Page views</h3>
                    <p className="mt-1 text-sm text-muted">Application Insights counts for this period.</p>
                    <div className="mt-4">
                      <InsightsTrafficChart key={`${theme}-${periodId}-traffic`} period={period} />
                    </div>
                  </div>
                  {shouldShowTopPages(period.topPages) ? (
                    <div className="panel p-4 md:p-5">
                      <h3 className="font-display text-xl font-semibold tracking-tight">Top pages</h3>
                      <p className="mt-1 text-sm text-muted">Paths only. Query strings are removed before publishing.</p>
                      <div className="mt-4">
                        <InsightsTopPagesChart key={`${theme}-${periodId}-pages`} period={period} />
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="panel mt-6 p-4 md:p-5">
                  <h3 className="font-display text-xl font-semibold tracking-tight">Top clicks</h3>
                  <p className="mt-1 text-sm text-muted">
                    Action clicks from Application Insights custom events. Page-view totals are unchanged. Every catalog
                    action is listed, including actions with no clicks in this period.
                  </p>
                  <div className="mt-4">
                    <InsightsTopClicksChart
                      key={`${theme}-${periodId}-clicks`}
                      rows={completeTopClicks(period.topClicks)}
                    />
                  </div>
                </div>
              </>
            ) : null}

            {reportable && period.engagement ? (
              <div className="mt-6">
                <h3 className="font-display text-xl font-semibold tracking-tight">Engagement highlights</h3>
                <p className="mt-1 text-sm text-muted">
                  Clarity averages from {period.engagement.daysCovered} stored day
                  {period.engagement.daysCovered === 1 ? "" : "s"} in this window. The export API only returns the last
                  1–3 days, so longer periods fill in as daily snapshots accumulate.
                </p>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Stat label="Avg scroll depth" value={formatMetric(period.engagement.avgScrollDepth, "%")} />
                  <Stat label="Avg engagement" value={formatMetric(period.engagement.avgEngagementSeconds, " s")} />
                  <Stat label="Rage click rate" value={formatMetric(period.engagement.rageClickRate, "%")} />
                  <Stat label="Dead click rate" value={formatMetric(period.engagement.deadClickRate, "%")} />
                </dl>
              </div>
            ) : null}
          </div>
        </SectionPanel>
      </div>
    </section>
  );
}

function emptyInsightPeriod(period: InsightPeriod | undefined): InsightPeriod {
  return {
    start: period?.start ?? "",
    end: period?.end ?? "",
    pageViews: 0,
    sessions: 0,
    visitors: 0,
    avgLoadMs: null,
    series: [],
    topPages: [],
    engagement: null,
  };
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel px-4 py-3">
      <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-faint">{label}</dt>
      <dd className="mt-1 font-display text-2xl font-semibold tracking-tight">{value}</dd>
    </div>
  );
}
