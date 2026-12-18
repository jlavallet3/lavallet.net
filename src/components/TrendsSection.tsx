import { useEffect, useState } from "react";
import { trackEvent } from "../lib/analytics";
import { formatCount, formatTimestamp, safeHttpUrl } from "../lib/format";
import { useTheme } from "../theme/ThemeProvider";
import type { TrendsFile } from "../types/trends";
import { AdoptionChart } from "./AdoptionChart";
import { McpPanel } from "./McpPanel";
import { MomentumChart } from "./MomentumChart";
import { NewsFeed } from "./NewsFeed";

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
  const { theme } = useTheme();

  function chooseMode(next: Mode) {
    if (next === mode) return;
    trackEvent("trends_mode_toggled", { mode: next });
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

  return (
    <section id="trends" className="mx-auto max-w-6xl px-5 py-16 md:py-24">
      <p className="kicker">01 — Signal</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h2 className="max-w-xl font-display text-4xl font-semibold tracking-tight md:text-5xl">
          AI & developer trends
        </h2>
      </div>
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
                    onClick={() => trackEvent("portfolio_cta_clicked", { label: source.label, target: href })}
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

            <div className="mt-8 grid gap-4 lg:grid-cols-2">
              <article className="panel min-w-0 p-4 md:p-5">
                <h3 className="font-display text-xl font-semibold tracking-tight">AI & developer ecosystem momentum</h3>
                <p className="mt-1 text-sm text-muted">
                  Index 0–100 for this run. Select a bar for the public number behind it.
                </p>
                <div className="mt-3">
                  <MomentumChart key={theme} items={trends.momentum} />
                </div>
              </article>
              <article className="panel min-w-0 p-4 md:p-5">
                <h3 className="font-display text-xl font-semibold tracking-tight">Stack & model adoption</h3>
                <p className="mt-1 text-sm text-muted">
                  Weekly marks until the pipeline has history, then one measured point per UTC day. Baseline points are
                  not live observations.
                </p>
                <div className="mt-3">
                  <AdoptionChart key={theme} adoption={trends.adoption} />
                </div>
              </article>
            </div>

            {trends.spotlight?.repos?.length || trends.spotlight?.models?.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {trends.spotlight.repos.slice(0, 6).map((repo) => (
                  <a
                    key={repo.name}
                    className="chip"
                    href={repo.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => trackEvent("portfolio_cta_clicked", { label: repo.name, target: repo.url })}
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
                    onClick={() => trackEvent("portfolio_cta_clicked", { label: model.id, target: model.url })}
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
    </section>
  );
}
