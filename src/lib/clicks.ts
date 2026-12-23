export function sectionClickPath(sectionId: string, action: "open" | "close"): string {
  return `/clicks/sections/${sectionId}/${action}`;
}

export function newsFilterClickPath(tag: string): string {
  const slug = tag
    .trim()
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `/clicks/trends/news/filter/${slug || "all"}`;
}
