import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AI_SCALING_GAP, AI_USE_BY_YEAR } from "../data/enterpriseSignals";
import { useChartTheme } from "../theme/useChartTheme";

export function UrgencyGapChart() {
  const theme = useChartTheme();
  const data = AI_USE_BY_YEAR.map((row) => ({ ...row }));

  return (
    <div className="w-full min-w-0">
      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <p className="rounded-xl border border-line bg-paper-2/60 px-3 py-2">
          <span className="block font-display text-2xl font-semibold tracking-tight text-signal">
            {AI_SCALING_GAP.usingAi}%
          </span>
          <span className="text-sm text-muted">use AI in at least one function</span>
        </p>
        <p className="rounded-xl border border-line bg-paper-2/60 px-3 py-2">
          <span className="block font-display text-2xl font-semibold tracking-tight text-copper">
            {AI_SCALING_GAP.stuck}%
          </span>
          <span className="text-sm text-muted">
            stuck in Experimenting ({AI_SCALING_GAP.experimenting}%) or Piloting ({AI_SCALING_GAP.piloting}%)
          </span>
        </p>
        <p className="rounded-xl border border-line bg-paper-2/60 px-3 py-2">
          <span className="block font-display text-2xl font-semibold tracking-tight text-good">
            {AI_SCALING_GAP.scaling}%
          </span>
          <span className="text-sm text-muted">scaling enterprise-wide</span>
        </p>
      </div>
      <div className="h-72 w-full min-w-0 md:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 12, left: 4, bottom: 0 }}>
            <CartesianGrid stroke={theme.grid} vertical={false} />
            <XAxis
              dataKey="year"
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
              width={48}
              tickFormatter={(value) => `${value}%`}
            />
            <Tooltip
              allowEscapeViewBox={{ x: false, y: false }}
              wrapperStyle={{ zIndex: 5, pointerEvents: "none", outline: "none" }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const rate = payload[0]?.value;
                return (
                  <div
                    className="chart-tip rounded-lg border border-line px-3 py-2 text-xs shadow-panel"
                    style={{ background: theme.tooltip, color: theme.ink }}
                  >
                    <p className="font-mono text-[11px] text-faint">{label}</p>
                    <p className="mt-1">Organizations using AI: {rate}%</p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="rate"
              name="Using AI"
              stroke={theme.colors[0]}
              fill={theme.colors[0]}
              fillOpacity={0.18}
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 0, fill: theme.colors[0] }}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
