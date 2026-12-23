import clickCatalog from "./clickCatalog.json";

export const CLICK_CATALOG: readonly string[] = clickCatalog;

export interface InsightTopClick {
  path: string;
  clicks: number;
}

const CATALOG_INDEX = new Map(CLICK_CATALOG.map((path, index) => [path, index]));

export function isClickPath(value: string): boolean {
  return value.startsWith("/clicks/") && !value.includes("?") && !value.includes("#");
}

export function catalogIndex(path: string): number {
  return CATALOG_INDEX.get(path) ?? CLICK_CATALOG.length;
}

/** Fill every catalog action, keep snapshot counts, and sort by count with catalog order for ties. */
export function completeTopClicks(rows: InsightTopClick[] | undefined): InsightTopClick[] {
  const counts = new Map<string, number>();
  for (const path of CLICK_CATALOG) counts.set(path, 0);
  for (const row of rows ?? []) {
    if (!row || typeof row.path !== "string" || !isClickPath(row.path)) continue;
    const clicks = typeof row.clicks === "number" && Number.isFinite(row.clicks) ? row.clicks : 0;
    counts.set(row.path, (counts.get(row.path) ?? 0) + clicks);
  }
  return [...counts.entries()]
    .map(([path, clicks]) => ({ path, clicks }))
    .sort((a, b) => b.clicks - a.clicks || catalogIndex(a.path) - catalogIndex(b.path) || a.path.localeCompare(b.path));
}

export function distinctTopPageCount(pages: Array<{ path: string }> | undefined): number {
  return new Set((pages ?? []).map((page) => page.path).filter(Boolean)).size;
}

export function shouldShowTopPages(pages: Array<{ path: string }> | undefined): boolean {
  return distinctTopPageCount(pages) >= 2;
}
