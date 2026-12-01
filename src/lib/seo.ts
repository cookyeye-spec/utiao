import { site } from "../config/site.mjs";
import type { LoadedMonth } from "./bulletins";
import { monthLabel } from "./dates";

export interface Crumb {
  name: string;
  href: string;
}

export function absolute(path: string): string {
  return new URL(path, site.url).href;
}

export function orgGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${site.url}/#organization`,
        name: site.name,
        alternateName: [site.domainLabel, site.fullName],
        url: `${site.url}/`,
        logo: {
          "@type": "ImageObject",
          url: `${site.url}/logo-512.png`,
          width: 512,
          height: 512,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${site.url}/#website`,
        name: site.name,
        alternateName: [site.domainLabel, site.fullName],
        url: `${site.url}/`,
        inLanguage: site.lang,
        publisher: { "@id": `${site.url}/#organization` },
      },
    ],
  };
}

export function breadcrumbLd(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absolute(crumb.href),
    })),
  };
}

export function datasetLd(loaded: LoadedMonth) {
  const label = monthLabel(loaded.id);
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "@id": `${site.url}/bulletin/${loaded.id}/#dataset`,
    name: `${label}美国移民排期表（Visa Bulletin）`,
    description: `美国国务院 ${label} Visa Bulletin 的职业移民与亲属移民最终裁定日（表A）和递件日（表B），按中国大陆、印度、墨西哥、菲律宾和其他国家分列。`,
    url: `${site.url}/bulletin/${loaded.id}/`,
    inLanguage: site.lang,
    temporalCoverage: loaded.id,
    dateModified: loaded.bulletin.fetched_at,
    ...(loaded.bulletin.published_date ? { datePublished: loaded.bulletin.published_date } : {}),
    isBasedOn: loaded.bulletin.source_url,
    creator: { "@id": `${site.url}/#organization` },
    isAccessibleForFree: true,
  };
}

export function collectionLd(name: string, path: string, itemPaths: string[]) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    url: absolute(path),
    inLanguage: site.lang,
    isPartOf: { "@id": `${site.url}/#website` },
  };
  if (itemPaths.length > 0) {
    data.mainEntity = {
      "@type": "ItemList",
      itemListElement: itemPaths.map((itemPath, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absolute(itemPath),
      })),
    };
  }
  return data;
}

export function newsArticleLd(options: {
  path: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified: string;
  citations: string[];
  series: boolean;
}) {
  const url = absolute(options.path);
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "@id": `${url}#article`,
    headline: options.headline,
    description: options.description,
    url,
    mainEntityOfPage: url,
    datePublished: options.datePublished,
    dateModified: options.dateModified,
    inLanguage: site.lang,
    image: [`${site.url}/og-default.png`],
    author: { "@id": `${site.url}/#organization` },
    publisher: { "@id": `${site.url}/#organization` },
  };
  if (options.citations.length > 0) data.citation = options.citations;
  if (options.series) {
    data.isPartOf = {
      "@type": "CreativeWorkSeries",
      "@id": `${site.url}/news/weekly/#series`,
      name: "油条移民周报",
      url: `${site.url}/news/weekly/`,
    };
  }
  return data;
}
