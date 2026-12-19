import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TrendsFile } from "../types/trends";
import { useChartTheme } from "../theme/useChartTheme";

export function AdoptionChart({ adoption }: { adoption: TrendsFile["adoption"] }) {
  const theme = useChartTheme();
  const rows = adoption.points.map((point) => ({
    label: point.label,
    live: point.live,
    ...point.values,
  }));

  return (
    <div className="h-80 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke={theme.grid} vertical={false} />
          <XAxis
            dataKey="label"
            stroke={theme.muted}
            tick={{ fill: theme.muted, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 100]}
            stroke={theme.muted}
            tick={{ fill: theme.muted, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={36}
          />
          <Tooltip
            allowEscapeViewBox={{ x: false, y: false }}
            wrapperStyle={{ zIndex: 5, pointerEvents: "none", outline: "none" }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const live = Boolean((payload[0]?.payload as { live?: boolean } | undefined)?.live);
              return (
                <div
                  className="chart-tip rounded-lg border border-line px-3 py-2 text-xs shadow-panel"
                  style={{ background: theme.tooltip, color: theme.ink }}
                >
                  <p className="font-mono text-[11px] text-faint">
                    {label}
                    {live ? " · measured" : " · baseline"}
                  </p>
                  <ul className="mt-1 space-y-0.5">
                    {payload.map((entry) => (
                      <li key={String(entry.dataKey)} style={{ color: entry.color }}>
                        {entry.name}: {entry.value}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: theme.muted }} />
          {adoption.series.map((series, index) => (
            <Line
              key={series.key}
              type="monotone"
              dataKey={series.key}
              name={series.name}
              stroke={theme.colors[index % theme.colors.length]}
              strokeWidth={2}
              dot={{ r: 2.5, strokeWidth: 0, fill: theme.colors[index % theme.colors.length] }}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
