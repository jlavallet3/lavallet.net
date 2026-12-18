import { useLayoutEffect, useState } from "react";
import { useTheme } from "./ThemeProvider";

export interface ChartTheme {
  colors: string[];
  grid: string;
  ink: string;
  muted: string;
  tooltip: string;
}

const FALLBACK: ChartTheme = {
  colors: ["#8adff0", "#f0b08a", "#9ee0be", "#c9d4ff"],
  grid: "rgba(231, 237, 245, 0.1)",
  ink: "#e7edf5",
  muted: "#b3bccb",
  tooltip: "#171d29",
};

export function useChartTheme(): ChartTheme {
  const { theme } = useTheme();
  const [value, setValue] = useState<ChartTheme>(FALLBACK);

  useLayoutEffect(() => {
    const style = getComputedStyle(document.documentElement);
    const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
    setValue({
      colors: [1, 2, 3, 4].map((index) => read(`--chart-${index}`, FALLBACK.colors[index - 1])),
      grid: read("--chart-grid", FALLBACK.grid),
      ink: read("--ink", FALLBACK.ink),
      muted: read("--muted", FALLBACK.muted),
      tooltip: read("--tooltip-bg", FALLBACK.tooltip),
    });
  }, [theme]);

  return value;
}
