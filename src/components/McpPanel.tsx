import { useEffect, useState } from "react";
import { site } from "../data/site";
import { trackClick } from "../lib/analytics";
import { buildTrace, type TraceStep } from "../lib/trace";
import { isTrendsFile, type TrendsFile } from "../types/trends";

type RunState = "idle" | "running" | "done" | "error";

export function McpPanel({
  trends,
  onTrends,
}: {
  trends: TrendsFile;
  onTrends: (next: TrendsFile) => void;
}) {
  const localTrace = buildTrace(trends);
  const [trace, setTrace] = useState<TraceStep[]>(localTrace);
  const [active, setActive] = useState(0);
  const [openStep, setOpenStep] = useState<number | null>(null);
  const [runState, setRunState] = useState<RunState>("idle");
  const [message, setMessage] = useState(
    site.mcpApiUrl
      ? "Live endpoint configured. The button calls it."
      : "v1 simulation. No model call leaves the browser.",
  );

  useEffect(() => {
    setTrace(buildTrace(trends));
  }, [trends]);

  useEffect(() => {
    if (runState !== "running") return;
    let cancelled = false;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, reduce ? 0 : ms);
      });

    async function play(steps: TraceStep[]) {
      for (let index = 0; index < steps.length; index += 1) {
        if (cancelled) return;
        setActive(index + 1);
        setOpenStep(index + 1);
        await wait(index === 1 ? 700 : 480);
      }
      if (!cancelled) {
        setRunState("done");
        if (!site.mcpApiUrl) {
          setMessage("Simulation finished. The JSON is the committed snapshot, not a live Foundry call.");
        }
      }
    }

    void play(trace);
    return () => {
      cancelled = true;
    };
  }, [runState, trace]);

  async function run() {
    trackClick("/clicks/trends/mcp/run", "portfolio_cta_clicked", {
      label: site.mcpApiUrl ? "Run live endpoint" : "Run live simulation",
      target: site.mcpApiUrl || "in-browser-simulation",
    });
    setRunState("running");
    setActive(0);
    setMessage(site.mcpApiUrl ? "Calling the gateway…" : "Replaying the trace on the committed snapshot…");

    if (!site.mcpApiUrl) {
      setTrace(buildTrace(trends));
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(site.mcpApiUrl, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ task: "developer-trends" }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Endpoint returned ${response.status}`);
      const body: unknown = await response.json();
      const parsed = readLive(body);
      if (!parsed) throw new Error("Endpoint JSON did not match the trends schema.");
      onTrends(parsed.trends);
      setTrace(parsed.trace ?? buildTrace(parsed.trends));
      setMessage("Rendered from the live endpoint.");
    } catch (error) {
      setRunState("error");
      setMessage(error instanceof Error ? error.message : "The live endpoint failed.");
    } finally {
      window.clearTimeout(timer);
    }
  }

  return (
    <div className="panel p-5 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker">Under the hood</p>
          <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight">MCP + Foundry, step by step</h3>
        </div>
        <button type="button" className="btn btn-solid" onClick={() => void run()} disabled={runState === "running"}>
          {site.mcpApiUrl ? "Run live endpoint" : "Run live simulation"}
        </button>
      </div>
      <p className="mt-3 max-w-3xl text-sm text-muted" aria-live="polite">
        {message}
      </p>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        <article className="rounded-xl border border-line p-4">
          <h4 className="font-display text-lg font-semibold">Pattern 1 · Scheduled JSON</h4>
          <p className="mt-2 text-sm text-muted">
            GitHub Actions runs <span className="font-mono text-xs">scripts/fetch-trends.mjs</span> every 12 hours and
            commits <span className="font-mono text-xs">public/data/trends.json</span>. Azure Static Web Apps serves
            that file from the free plan. No API key, no model call, data at most half a day old.
          </p>
        </article>
        <article className="rounded-xl border border-line p-4">
          <h4 className="font-display text-lg font-semibold">Pattern 2 · On demand</h4>
          <p className="mt-2 text-sm text-muted">
            FastAPI on Container Apps calls the MCP tools, then Microsoft Foundry returns the same JSON shape plus
            executive bullets. v1 replays that path in the browser. Set <span className="font-mono text-xs">VITE_MCP_API_URL</span>{" "}
            when the Container App exists and this button will call it.
          </p>
        </article>
      </div>

      <ol className="mt-6 space-y-3">
        {trace.map((step) => {
          const reached = active >= step.step;
          const open = openStep === step.step;
          return (
            <li key={step.step} className={`rounded-xl border p-4 ${reached ? "border-signal" : "border-line"}`}>
              <button
                type="button"
                className="flex w-full items-start justify-between gap-3 text-left"
                aria-expanded={open}
                onClick={() => {
                  const nextOpen = !open;
                  trackClick(
                    `/clicks/trends/mcp/step/${step.step}/${nextOpen ? "open" : "close"}`,
                    "mcp_step_toggled",
                    { step: String(step.step), action: nextOpen ? "open" : "close" },
                  );
                  setOpenStep(nextOpen ? step.step : null);
                }}
              >
                <span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal">
                    {step.step.toString().padStart(2, "0")}
                    {reached && runState !== "idle" ? " · reached" : ""}
                  </span>
                  <span className="mt-1 block font-display text-lg font-semibold">{step.name}</span>
                  <span className="mt-1 block text-sm text-muted">{step.body}</span>
                </span>
                <span className="font-mono text-[11px] text-faint">{open ? "Hide" : "JSON"}</span>
              </button>
              {open ? <pre className="payload mt-3">{JSON.stringify(step.payload, null, 2)}</pre> : null}
            </li>
          );
        })}
      </ol>

      {trends.synthesis?.bullets?.length ? (
        <div className="mt-6">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">Executive bullets in this snapshot</h4>
          <ul className="mt-3 space-y-2 text-sm">
            {trends.synthesis.bullets.map((bullet) => (
              <li key={bullet} className="grid grid-cols-[0.55rem_minmax(0,1fr)] gap-3">
                <span className="mt-[0.55rem] h-1.5 w-1.5 rounded-full bg-signal" aria-hidden="true" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
          {trends.synthesis.note ? <p className="mt-3 text-xs text-faint">{trends.synthesis.note}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

function readLive(body: unknown): { trends: TrendsFile; trace: TraceStep[] | null } | null {
  if (isTrendsFile(body)) return { trends: withDefaults(body), trace: null };
  if (!body || typeof body !== "object" || !("trends" in body)) return null;
  const record = body as { trends: unknown; trace?: unknown };
  if (!isTrendsFile(record.trends)) return null;
  const trace = Array.isArray(record.trace) ? (record.trace as TraceStep[]) : null;
  return { trends: withDefaults(record.trends), trace };
}

function withDefaults(trends: TrendsFile): TrendsFile {
  return {
    ...trends,
    warnings: trends.warnings ?? [],
    sources: trends.sources ?? [],
    spotlight: trends.spotlight ?? { repos: [], models: [] },
    modelPopularity: trends.modelPopularity,
    synthesis: trends.synthesis ?? { note: "", bullets: [] },
    pipeline: trends.pipeline ?? { id: "on-demand", cadence: "request", script: "mcp" },
  };
}
