import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FORTUNE_ADOPTION } from "../data/enterpriseSignals";
import { useChartTheme } from "../theme/useChartTheme";

export function FortuneAdoptionChart() {
  const theme = useChartTheme();
  const data = FORTUNE_ADOPTION.map((row) => ({ ...row }));

  return (
    <div className="h-[22rem] w-full min-w-0 md:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 36, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={theme.grid} horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            stroke={theme.muted}
            tick={{ fill: theme.muted, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `${value}%`}
          />
          <YAxis
            type="category"
            dataKey="short"
            width={108}
            stroke={theme.muted}
            tick={{ fill: theme.ink, fontSize: 12 }}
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
                  <p className="font-semibold">{row.name}</p>
                  <p className="mt-1">
                    {row.rate}% · {row.audience}
                  </p>
                  <p className="mt-1 text-muted">{row.note}</p>
                </div>
              );
            }}
          />
          <Bar dataKey="rate" name="Adoption" fill={theme.colors[0]} radius={[0, 6, 6, 0]} barSize={18}>
            <LabelList
              dataKey="rate"
              position="right"
              formatter={(value: number) => `${value}%`}
              fill={theme.ink}
              fontSize={12}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
