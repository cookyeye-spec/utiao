import { getCollection, type CollectionEntry } from "astro:content";

export type NewsEntry = CollectionEntry<"news">;

function byDateDesc(a: NewsEntry, b: NewsEntry): number {
  return a.data.date < b.data.date ? 1 : a.data.date > b.data.date ? -1 : 0;
}

export async function publishedNews(type?: "weekly" | "flash"): Promise<NewsEntry[]> {
  const all = await getCollection("news");
  const guides = all.filter((entry) => entry.data.draft !== true && entry.data.type === "guide");
  if (guides.length > 0) {
    console.warn(`跳过 ${guides.length} 篇已发布的经验文章：/guides/ 不在这一版。`);
  }
  const rows = all.filter((entry) => {
    if (entry.data.draft === true) return false;
    if (entry.data.type === "guide") return false;
    if (type && entry.data.type !== type) return false;
    return true;
  });
  const seen = new Set<string>();
  for (const entry of rows) {
    if (seen.has(entry.data.slug)) throw new Error(`slug 重复：${entry.data.slug}`);
    seen.add(entry.data.slug);
  }
  return rows.sort(byDateDesc);
}

export function newsPath(entry: NewsEntry): string {
  const prefix = entry.data.type === "flash" ? "/news/flash/" : "/news/weekly/";
  return `${prefix}${entry.data.slug}/`;
}

export function flashesDuring(weekly: NewsEntry, flashes: NewsEntry[]): NewsEntry[] {
  if (!weekly.data.week_start || !weekly.data.week_end) return [];
  const start = weekly.data.week_start.slice(0, 10);
  const end = weekly.data.week_end.slice(0, 10);
  return flashes.filter((flash) => {
    const day = flash.data.date.slice(0, 10);
    return day >= start && day <= end;
  });
}
