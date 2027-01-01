import { useEffect, useMemo, useRef, useState } from "react";
import {
  SOURCE_MCKINSEY_2026,
  SOURCE_OPENROUTER,
  SOURCE_MS_FY26_Q1,
  SOURCE_MS_SECURITY_AGENTS,
} from "../data/enterpriseSignals";
import { trackClick } from "../lib/analytics";
import { formatCount, formatTimestamp, safeHttpUrl } from "../lib/format";
import { useTheme } from "../theme/ThemeProvider";
import { llmUsageModels, type TrendsFile } from "../types/trends";
import { AdoptionChart } from "./AdoptionChart";
import { AgentDivideChart } from "./AgentDivideChart";
import { ChartCarousel, type CarouselSlide } from "./ChartCarousel";
import { FortuneAdoptionChart } from "./FortuneAdoptionChart";
import { McpPanel } from "./McpPanel";
import { ModelPopularityChart } from "./ModelPopularityChart";
import { MomentumChart } from "./MomentumChart";
import { NewsFeed } from "./NewsFeed";
import { SectionHeadingBar, SectionPanel, useSectionCollapse } from "./SectionCollapse";
import { SlideChrome } from "./SlideChrome";
import { UrgencyGapChart } from "./UrgencyGapChart";

type Mode = "scheduled" | "mcp";

function readMode(): Mode {
  const value = new URLSearchParams(window.location.search).get("signal");
  return value === "mcp" ? "mcp" : "scheduled";
}

export function TrendsSection({
  trends,
  loading,
  error,
  onTrends,
}: {
  trends: TrendsFile | null;
  loading: boolean;
  error: string | null;
  onTrends: (next: TrendsFile) => void;
}) {
  const [mode, setMode] = useState<Mode>(readMode);
  const { expanded } = useSectionCollapse("trends");
  const [chartEpoch, setChartEpoch] = useState(0);
  const wasExpanded = useRef(expanded);
  const { theme } = useTheme();
  const slides = useMemo<CarouselSlide[]>(() => {
    if (!trends) return [];
    const models = llmUsageModels(trends);
    const lead = models[0];
    const windowLabel =
      trends.modelPopularity?.windowStart && trends.modelPopularity?.windowEnd
        ? `${trends.modelPopularity.windowStart} to ${trends.modelPopularity.windowEnd}`
        : "the latest 30-day OpenRouter window";
    const popularityTakeaway = lead
      ? `${lead.name.replace(/^[^:]+:\s*/, "")} led OpenRouter with ${lead.tokens.toLocaleString("en-US")} tokens from ${windowLabel}, ${(lead.share * 100).toFixed(1)}% of tokens routed through that API.`
      : "OpenRouter token counts show which open and closed models developers are routing through that API.";
    const momentumLead = [...trends.momentum].sort((a, b) => b.score - a.score)[0];
    const momentumTakeaway = momentumLead
      ? `${momentumLead.name} leads this snapshot at index ${momentumLead.score} on a 0–100 scale built from public GitHub, Hugging Face, and Hacker News signals.`
      : "The momentum index is rebuilt from public GitHub stars, Hugging Face trending scores, and Hacker News points.";

    return [
      {
        id: "fortune-adoption",
        title: "Fortune 500 Microsoft AI & Agent Adoption",
        pill: "Fortune 500",
        content: (
          <SlideChrome
            intro="Verified Microsoft enterprise adoption rates for Copilot, Foundry, and production agents."
            takeaway="Enterprise AI is no longer experimental—4 in 5 Fortune 500 companies are already building on Microsoft Foundry and running active agents in production."
            sources={[SOURCE_MS_FY26_Q1, SOURCE_MS_SECURITY_AGENTS]}
          >
            <FortuneAdoptionChart key={theme} />
          </SlideChrome>
        ),
      },
      {
        id: "urgency-gap",
        title: "The Enterprise AI Urgency Gap: Adoption vs. Production Scaling",
        pill: "Urgency gap",
        content: (
          <SlideChrome
            intro="McKinsey Global Survey: organizations using AI in at least one function, 2017–2026, with the 2026 production-scaling split."
            takeaway="Nearly 9 in 10 organizations use AI, but more than half are still stuck in pilots—bridging from prototype to governed Azure production is where enterprise architects create immediate ROI."
            sources={[SOURCE_MCKINSEY_2026]}
          >
            <UrgencyGapChart key={theme} />
          </SlideChrome>
        ),
      },
      {
        id: "agent-divide",
        title: "The Agentic AI Divide: $1B+ Enterprises Pulling Ahead",
        pill: "Agent divide",
        content: (
          <SlideChrome
            intro="McKinsey State of AI 2026 Exhibit 2: AI agent maturity for $1B+ enterprises versus smaller organizations, with 2025–2026 scaling rates."
            takeaway="Large enterprises accelerated agent scaling from 27% to 40% in a single year while smaller teams stalled at 22%—waiting on multi-agent architecture means falling behind fast."
            sources={[SOURCE_MCKINSEY_2026]}
          >
            <AgentDivideChart key={theme} />
          </SlideChrome>
        ),
      },
      {
        id: "model-popularity",
        title: "Live LLM popularity on OpenRouter",
        pill: "Model popularity",
        content: (
          <SlideChrome
            intro={`Open and closed models ranked by tokens processed on OpenRouter, ${windowLabel}. This is traffic through OpenRouter, refreshed with the scheduled snapshot.`}
            takeaway={popularityTakeaway}
            sources={[
              SOURCE_OPENROUTER,
              {
                label: "OpenRouter daily rankings CSV",
                href: trends.modelPopularity?.sourceUrl || "https://openrouter.ai/api/v1/datasets/exports/rankings-daily/latest.csv",
              },
            ]}
          >
            <ModelPopularityChart key={theme} models={models} />
          </SlideChrome>
        ),
      },
      {
        id: "ecosystem-momentum",
        title: "AI & developer ecosystem momentum",
        pill: "Momentum",
        content: (
          <SlideChrome
            intro="Index 0–100 for this run. Select a bar for the public number behind it."
            takeaway={momentumTakeaway}
            sources={trends.sources.map((source) => ({ label: source.label, href: source.url }))}
          >
            <MomentumChart key={theme} items={trends.momentum} />
          </SlideChrome>
        ),
      },
      {
        id: "stack-adoption",
        title: "Stack & model adoption",
        pill: "Stack adoption",
        content: (
          <SlideChrome
            intro="Weekly marks until the pipeline has history, then one measured point per UTC day. Baseline points are not live observations."
            takeaway="This index tracks .NET, FastAPI, Microsoft Foundry, and open-model signals over time so the live stack picture stays visible between scheduled refreshes."
            sources={trends.sources.map((source) => ({ label: source.label, href: source.url }))}
          >
            <AdoptionChart key={theme} adoption={trends.adoption} />
          </SlideChrome>
        ),
      },
    ];
  }, [theme, trends]);

  function chooseMode(next: Mode) {
    if (next === mode) return;
    trackClick(`/clicks/trends/mode/${next}`, "trends_mode_toggled", { mode: next });
    setMode(next);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (mode === "mcp") params.set("signal", "mcp");
    else params.delete("signal");
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", next);
  }, [mode]);

  useEffect(() => {
    if (expanded && !wasExpanded.current) {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const remountCharts = () => {
        setChartEpoch((epoch) => epoch + 1);
        window.dispatchEvent(new Event("resize"));
      };
      const frame = window.requestAnimationFrame(remountCharts);
      const timer = window.setTimeout(remountCharts, reduceMotion ? 0 : 300);
      wasExpanded.current = true;
      return () => {
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
      };
    }
    if (!expanded) wasExpanded.current = false;
    return undefined;
  }, [expanded]);

  return (
    <section
      id="trends"
      className={`section-shell mx-auto max-w-6xl px-5 ${expanded ? "" : "is-collapsed"}`}
      aria-labelledby="trends-heading"
    >
      <SectionHeadingBar sectionId="trends" kicker="01 — Trends" title="AI & developer trends" updated />
      <SectionPanel sectionId="trends">
      <p className="mt-4 max-w-2xl text-muted">
        Two ways to feed this page. The default is a free scheduled pipeline. The other is the on-demand path a
        Foundry service would take, shown as a walkthrough until that API is deployed.
      </p>

      <div className="seg mt-8" role="tablist" aria-label="Trends data source">
        <button
          type="button"
          role="tab"
          id="tab-scheduled"
          aria-selected={mode === "scheduled"}
          aria-controls="trends-panel"
          className={mode === "scheduled" ? "is-active" : ""}
          onClick={() => chooseMode("scheduled")}
        >
          <span className="seg-title">Scheduled Pipeline</span>
          <span className="seg-note">Default · $0 static JSON</span>
        </button>
        <button
          type="button"
          role="tab"
          id="tab-mcp"
          aria-selected={mode === "mcp"}
          aria-controls="trends-panel"
          className={mode === "mcp" ? "is-active" : ""}
          onClick={() => chooseMode("mcp")}
        >
          <span className="seg-title">On-Demand MCP + Foundry</span>
          <span className="seg-note">Interactive under-the-hood trace</span>
        </button>
      </div>

      <div id="trends-panel" role="tabpanel" aria-labelledby={mode === "mcp" ? "tab-mcp" : "tab-scheduled"} className="mt-6">
        {loading ? <p className="font-mono text-sm text-faint">Loading the latest snapshot…</p> : null}
        {error ? <p className="text-sm text-bad">{error}</p> : null}

        {trends ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-faint">
                Last updated {formatTimestamp(trends.generatedAt)}
              </p>
              {trends.sources.map((source) => {
                const href = safeHttpUrl(source.url);
                const className = source.ok ? "chip" : "chip opacity-50";
                return href ? (
                  <a
                    key={source.id}
                    className={className}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() =>
                      trackClick("/clicks/trends/sources", "portfolio_cta_clicked", {
                        label: source.label,
                        target: href,
                      })
                    }
                  >
                    {source.label}
                    {source.ok ? "" : " · unavailable"}
                  </a>
                ) : (
                  <span key={source.id} className={className}>
                    {source.label}
                  </span>
                );
              })}
            </div>

            {mode === "mcp" ? (
              <div className="mt-6">
                <McpPanel trends={trends} onTrends={onTrends} />
              </div>
            ) : (
              <p className="mt-4 max-w-3xl text-sm text-muted">
                Reading <span className="font-mono text-xs">public/data/trends.json</span>, refreshed by{" "}
                <span className="font-mono text-xs">.github/workflows/update-trends.yml</span>. Indexes are built from
                public GitHub stars, Hugging Face trending scores, Hacker News points, and Microsoft blogs.
              </p>
            )}

            <ChartCarousel key={chartEpoch} slides={slides} active={expanded} />

            {trends.spotlight?.repos?.length || trends.spotlight?.models?.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {trends.spotlight.repos.slice(0, 6).map((repo) => (
                  <a
                    key={repo.name}
                    className="chip"
                    href={repo.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() =>
                      trackClick("/clicks/trends/spotlight", "portfolio_cta_clicked", {
                        label: repo.name,
                        target: repo.url,
                      })
                    }
                  >
                    {repo.name} · {formatCount(repo.stars)}
                  </a>
                ))}
                {trends.spotlight.models.slice(0, 3).map((model) => (
                  <a
                    key={model.id}
                    className="chip"
                    href={model.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() =>
                      trackClick("/clicks/trends/spotlight", "portfolio_cta_clicked", {
                        label: model.id,
                        target: model.url,
                      })
                    }
                  >
                    {model.id}
                  </a>
                ))}
              </div>
            ) : null}

            <div className="mt-10">
              <h3 className="font-display text-2xl font-semibold tracking-tight">Tech news</h3>
              <p className="mt-2 max-w-2xl text-sm text-muted">
                Bullets from the same snapshot. Tags are assigned from the title and the source.
              </p>
              <div className="mt-5">
                <NewsFeed stories={trends.stories} />
              </div>
            </div>
          </>
        ) : null}
      </div>
      </SectionPanel>
    </section>
  );
}
