import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { trackClick } from "../lib/analytics";
import type { MomentumItem } from "../types/trends";
import { useChartTheme } from "../theme/useChartTheme";

function barId(entry: unknown): string | null {
  if (!entry || typeof entry !== "object") return null;
  const record = entry as { id?: unknown; payload?: { id?: unknown } };
  if (typeof record.id === "string") return record.id;
  if (typeof record.payload?.id === "string") return record.payload.id;
  return null;
}

const SHORT: Record<string, string> = {
  "Open models": "Open models",
  "LLM & agent repos": "LLM repos",
  ".NET ecosystem": ".NET",
  "FastAPI & Python APIs": "FastAPI",
  "Azure libraries": "Azure",
  "HN AI front page": "HN AI",
};

export function MomentumChart({ items }: { items: MomentumItem[] }) {
  const theme = useChartTheme();
  const data = items.map((item) => ({
    ...item,
    short: SHORT[item.name] ?? item.name,
  }));
  const [focusId, setFocusId] = useState<string | null>(null);
  const focus = data.find((item) => item.id === focusId) ?? null;

  return (
    <div className="w-full min-w-0">
    <div className="h-80 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={theme.grid} horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            stroke={theme.muted}
            tick={{ fill: theme.muted, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="short"
            width={104}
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
              const delta =
                row.deltaBasis === "previous-run"
                  ? `${row.delta > 0 ? "+" : ""}${row.delta} since last run`
                  : "No earlier run to compare";
              return (
                <div
                  className="chart-tip max-w-[13rem] rounded-lg border border-line px-3 py-2 text-xs shadow-panel"
                  style={{ background: theme.tooltip, color: theme.ink }}
                >
                  <p className="font-semibold">{row.name}</p>
                  <p className="mt-1">Index {row.score}</p>
                  <p className="mt-1 break-words text-muted">{row.detail}</p>
                  <p className="mt-1 font-mono text-[11px] text-faint">{delta}</p>
                </div>
              );
            }}
          />
          <Bar
            dataKey="score"
            name="Index"
            fill={theme.colors[0]}
            radius={[0, 6, 6, 0]}
            barSize={14}
            onMouseEnter={(entry) => {
              const id = barId(entry);
              if (id) setFocusId(id);
            }}
            onClick={(entry) => {
              const id = barId(entry);
              if (id) {
                trackClick(`/clicks/trends/momentum/${id}`, "momentum_bar_selected", { momentumId: id });
                setFocusId(id);
              }
            }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
      <p className="mt-2 min-h-[2.5rem] text-sm text-muted">
        {focus ? (
          <>
            <span className="text-ink">{focus.name}.</span> {focus.detail}
          </>
        ) : (
          "Select a bar to see the public signal behind the index."
        )}
      </p>
    </div>
  );
}
