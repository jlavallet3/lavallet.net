import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCount, safeHttpUrl } from "../lib/format";
import { trackEvent } from "../lib/analytics";
import type { ModelSignal } from "../types/trends";
import { useChartTheme } from "../theme/useChartTheme";

function shortName(id: string): string {
  const leaf = id.includes("/") ? id.slice(id.indexOf("/") + 1) : id;
  return leaf.length > 22 ? `${leaf.slice(0, 21)}…` : leaf;
}

export function ModelPopularityChart({ models }: { models: ModelSignal[] }) {
  const theme = useChartTheme();
  const data = models.map((model) => ({
    ...model,
    short: shortName(model.id),
  }));

  if (!data.length) {
    return <p className="text-sm text-muted">Model popularity is unavailable in this snapshot.</p>;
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
              tickFormatter={(value) => formatCount(Number(value))}
            />
            <YAxis
              type="category"
              dataKey="short"
              width={118}
              stroke={theme.muted}
              tick={{ fill: theme.ink, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: theme.grid }}
              allowEscapeViewBox={{ x: false, y: false }}
              wrapperStyle={{ zIndex: 5, pointerEvents: "none", outline: "none" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0]?.payload as (typeof data)[number] | undefined;
                if (!row) return null;
                return (
                  <div
                    className="chart-tip max-w-[16rem] rounded-lg border border-line px-3 py-2 text-xs shadow-panel"
                    style={{ background: theme.tooltip, color: theme.ink }}
                  >
                    <p className="break-words font-semibold">{row.id}</p>
                    <p className="mt-1 text-muted">{row.pipeline || "model"}</p>
                    <p className="mt-1">
                      {row.downloads.toLocaleString("en-US")} downloads · {row.likes.toLocaleString("en-US")} likes
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="downloads" name="Downloads" fill={theme.colors[2]} radius={[0, 6, 6, 0]} barSize={14} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-3 grid gap-2">
        {data.map((model) => {
          const href = safeHttpUrl(model.url);
          const label = (
            <>
              <span className="break-all font-medium text-ink">{model.id}</span>
              <span className="break-words font-mono text-[11px] leading-snug text-faint">
                {model.pipeline || "model"} · {formatCount(model.downloads)} downloads · {formatCount(model.likes)} likes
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
                  onClick={() => trackEvent("portfolio_cta_clicked", { label: model.id, target: href })}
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
