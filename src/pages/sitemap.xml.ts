import type { APIRoute } from "astro";
import { site } from "../config/site.mjs";
import { getMonths, latestMonth } from "../lib/bulletins";
import { newsPath, publishedNews } from "../lib/news";

function urlEntry(loc: string, lastmod?: string): string {
  const last = lastmod ? `<lastmod>${lastmod}</lastmod>` : "";
  return `<url><loc>${loc}</loc>${last}</url>`;
}

export const GET: APIRoute = async () => {
  const months = getMonths();
  const latest = latestMonth().bulletin.fetched_at.slice(0, 10);
  const posts = await publishedNews();
  const body = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    urlEntry(`${site.url}/`, latest),
    urlEntry(`${site.url}/bulletin/`, latest),
    ...months.map((month) =>
      urlEntry(`${site.url}/bulletin/${month.id}/`, month.bulletin.fetched_at.slice(0, 10)),
    ),
    urlEntry(`${site.url}/news/`),
    urlEntry(`${site.url}/news/weekly/`),
    urlEntry(`${site.url}/news/flash/`),
    ...posts.map((post) =>
      urlEntry(`${site.url}${newsPath(post)}`, (post.data.updated ?? post.data.date).slice(0, 10)),
    ),
    urlEntry(`${site.url}/about/`),
    urlEntry(`${site.url}/sources/`),
    urlEntry(`${site.url}/disclaimer/`),
    `</urlset>`,
  ].join("");
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
