import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { InsightTopClick } from "../data/clickCatalog";
import type { InsightPeriod } from "../types/insights";
import { useChartTheme } from "../theme/useChartTheme";

function ChartTip({
  active,
  payload,
  label,
  theme,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
  theme: { tooltip: string; ink: string };
}) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="chart-tip rounded-lg border border-line px-3 py-2 text-xs shadow-panel"
      style={{ background: theme.tooltip, color: theme.ink }}
    >
      <p className="font-mono text-[11px] text-faint">{label}</p>
      <ul className="mt-1 space-y-0.5">
        {payload.map((entry) => (
          <li key={String(entry.name)} style={{ color: entry.color }}>
            {entry.name}: {entry.value}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function InsightsTrafficChart({ period }: { period: InsightPeriod }) {
  const theme = useChartTheme();
  return (
    <div className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={period.series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke={theme.grid} vertical={false} />
          <XAxis
            dataKey="label"
            stroke={theme.muted}
            tick={{ fill: theme.muted, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            allowDecimals={false}
            stroke={theme.muted}
            tick={{ fill: theme.muted, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={36}
          />
          <Tooltip
            allowEscapeViewBox={{ x: false, y: false }}
            wrapperStyle={{ zIndex: 5, pointerEvents: "none", outline: "none" }}
            content={<ChartTip theme={theme} />}
          />
          <Line
            type="monotone"
            dataKey="pageViews"
            name="Page views"
            stroke={theme.colors[0]}
            strokeWidth={2}
            dot={{ r: 2.5, strokeWidth: 0, fill: theme.colors[0] }}
            activeDot={{ r: 4 }}
          />
          <Line
            type="monotone"
            dataKey="sessions"
            name="Sessions"
            stroke={theme.colors[1]}
            strokeWidth={2}
            dot={{ r: 2.5, strokeWidth: 0, fill: theme.colors[1] }}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function InsightsTopPagesChart({ period }: { period: InsightPeriod }) {
  const theme = useChartTheme();
  const rows = period.topPages.map((page) => ({
    ...page,
    short: page.path.length > 22 ? `${page.path.slice(0, 20)}…` : page.path,
  }));

  if (!rows.length) {
    return <p className="text-sm text-muted">No page paths were recorded for this period.</p>;
  }

  return (
    <div className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={theme.grid} horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            stroke={theme.muted}
            tick={{ fill: theme.muted, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="short"
            width={120}
            stroke={theme.muted}
            tick={{ fill: theme.muted, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            allowEscapeViewBox={{ x: false, y: false }}
            wrapperStyle={{ zIndex: 5, pointerEvents: "none", outline: "none" }}
            content={<ChartTip theme={theme} />}
          />
          <Bar dataKey="views" name="Views" fill={theme.colors[2]} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function InsightsTopClicksChart({ rows }: { rows: InsightTopClick[] }) {
  const max = Math.max(1, ...rows.map((row) => row.clicks));

  return (
    <ol className="top-clicks max-h-[36rem] space-y-2 overflow-y-auto pr-1" aria-label="Top clicks">
      {rows.map((row) => (
        <li key={row.path} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <span className="sr-only">
            {row.path}: {row.clicks}
          </span>
          <div className="min-w-0">
            <p className="truncate font-mono text-xs text-ink">{row.path}</p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper-2">
              <div
                className="h-full rounded-full bg-signal"
                style={{ width: `${(row.clicks / max) * 100}%` }}
              />
            </div>
          </div>
          <span className="font-mono text-sm text-muted">{row.clicks}</span>
        </li>
      ))}
    </ol>
  );
}
