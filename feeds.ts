import { XMLParser } from "fast-xml-parser";
import { SOURCES, type Source } from "./sources";

export type Item = {
  title: string;
  url: string;
  source: string;
  published: number; // ms since epoch, 0 if unknown
  snippet: string;
};

const MAX_AGE_MS = 36 * 60 * 60 * 1000;
const REVALIDATE_SECONDS = 3600;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
});

function text(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (Array.isArray(v)) return text(v[0]);
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("#text" in o) return text(o["#text"]);
  }
  return "";
}

function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;|&apos;/g, "'")
    .replace(/&#8217;/g, "’")
    .replace(/&#8216;/g, "‘")
    .replace(/&#8220;/g, "“")
    .replace(/&#8221;/g, "”")
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
}

function atomLink(link: unknown): string {
  const links = Array.isArray(link) ? link : [link];
  for (const l of links) {
    if (typeof l === "string") return l;
    if (l && typeof l === "object") {
      const o = l as Record<string, string>;
      if (!o["@_rel"] || o["@_rel"] === "alternate") return o["@_href"] || "";
    }
  }
  return "";
}

function parseFeed(xml: string, src: Source): Item[] {
  const doc = parser.parse(xml);
  const rssItems = doc?.rss?.channel?.item;
  const atomItems = doc?.feed?.entry;
  const raw = rssItems ?? atomItems ?? [];
  const list = Array.isArray(raw) ? raw : [raw];

  return list
    .map((it: Record<string, unknown>): Item | null => {
      let title = decode(text(it.title));
      let url = rssItems ? text(it.link) : atomLink(it.link);
      if (!url && it.guid) url = text(it.guid);
      if (!title || !/^https?:\/\//.test(url)) return null;

      // Google News items name the real outlet in <source> and append " - Outlet" to the title.
      let source = src.name;
      const gSource = text(it.source);
      if (src.name === "Google News" && gSource) {
        source = decode(gSource);
        const suffix = " - " + source;
        if (title.endsWith(suffix)) title = title.slice(0, -suffix.length);
      }

      const dateStr = text(it.pubDate) || text(it.published) || text(it.updated) || text(it["dc:date"]);
      const published = dateStr ? Date.parse(dateStr) || 0 : 0;

      const rawSnippet = text(it.description) || text(it.summary) || text(it.content) || "";
      const snippet = src.name === "Google News" ? "" : decode(rawSnippet).slice(0, 280);

      return { title, url, source, published, snippet };
    })
    .filter((x): x is Item => x !== null);
}

async function fetchSource(src: Source): Promise<Item[]> {
  try {
    const res = await fetch(src.url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; MorningSignal/1.0; +news reader)" },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return [];
    return parseFeed(await res.text(), src);
  } catch {
    return [];
  }
}

function normalize(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
}

export async function fetchAllItems(): Promise<{ items: Item[]; sourcesOk: number }> {
  const results = await Promise.all(SOURCES.map(fetchSource));
  const sourcesOk = results.filter((r) => r.length > 0).length;
  const now = Date.now();
  const seenTitle = new Set<string>();
  const seenUrl = new Set<string>();
  const items: Item[] = [];

  for (const it of results.flat()) {
    if (it.published && now - it.published > MAX_AGE_MS) continue;
    const t = normalize(it.title);
    if (seenTitle.has(t) || seenUrl.has(it.url)) continue;
    seenTitle.add(t);
    seenUrl.add(it.url);
    items.push(it);
  }

  items.sort((a, b) => b.published - a.published);
  return { items: items.slice(0, 300), sourcesOk };
}
