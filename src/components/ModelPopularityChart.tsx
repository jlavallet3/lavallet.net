import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatTokens, safeHttpUrl } from "../lib/format";
import { trackClick } from "../lib/analytics";
import type { LlmUsageSignal } from "../types/trends";
import { useChartTheme } from "../theme/useChartTheme";

function displayName(name: string): string {
  return name.replace(/^[^:]+:\s*/, "");
}

function shortName(name: string): string {
  const clean = displayName(name).replace(" (free)", " free").replace(/^DeepSeek\s+/, "DS ");
  return clean.length > 20 ? `${clean.slice(0, 19)}…` : clean;
}

export function ModelPopularityChart({ models }: { models: LlmUsageSignal[] }) {
  const theme = useChartTheme();
  const data = models.map((model) => ({
    ...model,
    label: displayName(model.name),
    short: shortName(model.name),
  }));

  if (!data.length) {
    return <p className="text-sm text-muted">OpenRouter model usage is unavailable in this snapshot.</p>;
  }

  return (
    <div className="w-full min-w-0">
      <div className="h-[22rem] w-full min-w-0 md:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
            <CartesianGrid stroke={theme.grid} horizontal={false} />
            <XAxis
              type="number"
              stroke={theme.muted}
              tick={{ fill: theme.muted, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => formatTokens(Number(value))}
            />
            <YAxis
              type="category"
              dataKey="short"
              width={132}
              stroke={theme.muted}
              tick={{ fill: theme.ink, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: theme.grid }}
              allowEscapeViewBox={{ x: false, y: true }}
              wrapperStyle={{ zIndex: 5, pointerEvents: "none", outline: "none", maxWidth: "11.5rem" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0]?.payload as (typeof data)[number] | undefined;
                if (!row) return null;
                return (
                  <div
                    className="chart-tip max-w-[11.5rem] rounded-lg border border-line px-3 py-2 text-xs shadow-panel"
                    style={{ background: theme.tooltip, color: theme.ink }}
                  >
                    <p className="break-words font-semibold">{row.label}</p>
                    <p className="mt-1 text-muted">{row.author}</p>
                    <p className="mt-1">
                      {formatTokens(row.tokens)} tokens · {(row.share * 100).toFixed(1)}% share
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="tokens" name="Tokens" fill={theme.colors[2]} radius={[0, 6, 6, 0]} barSize={14} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-3 grid gap-2">
        {data.map((model) => {
          const href = safeHttpUrl(model.url);
          const label = (
            <>
              <span className="break-words font-medium text-ink">{displayName(model.name)}</span>
              <span className="break-words font-mono text-[11px] leading-snug text-faint">
                {model.author} · {formatTokens(model.tokens)} tokens · {(model.share * 100).toFixed(1)}%
              </span>
            </>
          );
          return (
            <li key={model.id}>
              {href ? (
                <a
                  className="grid gap-1 rounded-lg border border-line px-3 py-2 text-sm no-underline hover:border-signal"
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() =>
                    trackClick("/clicks/trends/models", "portfolio_cta_clicked", { label: model.name, target: href })
                  }
                >
                  {label}
                </a>
              ) : (
                <span className="grid gap-1 rounded-lg border border-line px-3 py-2 text-sm">{label}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
