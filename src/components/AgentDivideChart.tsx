import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AGENT_MATURITY_2026, AGENT_SCALING_YOY } from "../data/enterpriseSignals";
import { useChartTheme } from "../theme/useChartTheme";

export function AgentDivideChart() {
  const theme = useChartTheme();
  const data = AGENT_MATURITY_2026.map((row) => ({ ...row }));

  return (
    <div className="w-full min-w-0">
      <div className="mb-4 grid gap-2 sm:grid-cols-2">
        <p className="rounded-xl border border-line bg-paper-2/60 px-3 py-2">
          <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-faint">$1B+ enterprises</span>
          <span className="mt-1 block font-display text-xl font-semibold tracking-tight">
            Scaling {AGENT_SCALING_YOY.enterprise2025}% → {AGENT_SCALING_YOY.enterprise2026}%
          </span>
          <span className="text-sm text-muted">+13 pts in one year</span>
        </p>
        <p className="rounded-xl border border-line bg-paper-2/60 px-3 py-2">
          <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-faint">&lt;$1B organizations</span>
          <span className="mt-1 block font-display text-xl font-semibold tracking-tight">
            Scaling {AGENT_SCALING_YOY.smaller2025}% → {AGENT_SCALING_YOY.smaller2026}%
          </span>
          <span className="text-sm text-muted">Flat year over year</span>
        </p>
      </div>
      <div className="h-80 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 8 }}>
            <CartesianGrid stroke={theme.grid} vertical={false} />
            <XAxis
              dataKey="stage"
              stroke={theme.muted}
              tick={{ fill: theme.muted, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              interval={0}
            />
            <YAxis
              domain={[0, 50]}
              ticks={[0, 10, 20, 30, 40, 50]}
              stroke={theme.muted}
              tick={{ fill: theme.muted, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={48}
              tickFormatter={(value) => `${value}%`}
            />
            <Tooltip
              cursor={{ fill: theme.grid }}
              allowEscapeViewBox={{ x: false, y: false }}
              wrapperStyle={{ zIndex: 5, pointerEvents: "none", outline: "none" }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div
                    className="chart-tip rounded-lg border border-line px-3 py-2 text-xs shadow-panel"
                    style={{ background: theme.tooltip, color: theme.ink }}
                  >
                    <p className="font-semibold">{label}</p>
                    <ul className="mt-1 space-y-0.5">
                      {payload.map((entry) => (
                        <li key={String(entry.dataKey)} style={{ color: entry.color }}>
                          {entry.name}: {entry.value}%
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12, color: theme.muted }} />
            <Bar dataKey="enterprise" name="$1B+ enterprises" fill={theme.colors[0]} radius={[6, 6, 0, 0]} />
            <Bar dataKey="smaller" name="<$1B organizations" fill={theme.colors[1]} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
