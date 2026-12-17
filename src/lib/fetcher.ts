import { getBrands, getSources, normalizeUrl, updateSourceLastFetched } from "./db";
import { MonitoredBrand, NewsSource, RawNewsItem } from "./types";

function decodeEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, "$1")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
}

function stripHtml(html: string | undefined): string {
  if (!html) return "";
  return decodeEntities(html)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(block: string, tagName: string): string | undefined {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const match = block.match(re);
  return match ? match[1].trim() : undefined;
}

function extractLink(block: string): string | undefined {
  const stdLink = extractTag(block, "link");
  if (stdLink && stdLink.startsWith("http")) {
    return decodeEntities(stdLink).trim();
  }
  const atomHref = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i);
  if (atomHref?.[1]) {
    return decodeEntities(atomHref[1]).trim();
  }
  return undefined;
}

function extractImageUrl(block: string): string | null {
  const mediaContent = block.match(/<media:content[^>]+url=["']([^"']+)["']/i);
  if (mediaContent?.[1]?.startsWith("http")) return decodeEntities(mediaContent[1]);

  const mediaThumb = block.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i);
  if (mediaThumb?.[1]?.startsWith("http")) return decodeEntities(mediaThumb[1]);

  const enclosure = block.match(/<enclosure[^>]+url=["']([^"']+)["']/i);
  if (enclosure?.[1]?.startsWith("http")) return decodeEntities(enclosure[1]);

  const decoded = decodeEntities(block);
  const imgTag = decoded.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
  if (imgTag?.[1] && !/google\.com\/|gstatic\.com\/|pixel|tracker/i.test(imgTag[1])) {
    return imgTag[1];
  }

  return null;
}

export async function fetchOgImage(articleUrl: string): Promise<string | null> {
  try {
    const res = await fetch(articleUrl, {
      redirect: "follow",
      signal: AbortSignal.timeout(4000),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
      },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return null;

    const html = (await res.text()).slice(0, 60000);
    const patterns = [
      /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["'](https?:\/\/[^"']+)["']/i,
      /<meta[^>]+content=["'](https?:\/\/[^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i,
      /<meta[^>]+name=["']twitter:image["'][^>]+content=["'](https?:\/\/[^"']+)["']/i,
      /<meta[^>]+content=["'](https?:\/\/[^"']+)["'][^>]+name=["']twitter:image["']/i,
    ];

    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match?.[1]) {
        const candidate = decodeEntities(match[1]).trim();
        if (!/news\.google\.com|lh3\.googleusercontent\.com\/.*=s\d+-w\d+/i.test(candidate)) {
          return candidate;
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

interface ParsedFeedEntry {
  title: string;
  link: string;
  snippet: string;
  pubDate: string;
  creator?: string;
  imageUrl: string | null;
}

function parseXmlFeed(xml: string, limit: number): ParsedFeedEntry[] {
  const blocks: string[] = [];
  const itemMatches = xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi);
  for (const m of itemMatches) {
    blocks.push(m[1]);
    if (blocks.length >= limit) break;
  }

  if (blocks.length === 0) {
    const entryMatches = xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi);
    for (const m of entryMatches) {
      blocks.push(m[1]);
      if (blocks.length >= limit) break;
    }
  }

  const entries: ParsedFeedEntry[] = [];
  for (const block of blocks) {
    const title = stripHtml(extractTag(block, "title"));
    const link = extractLink(block);
    if (!title || !link) continue;

    const rawDesc =
      extractTag(block, "description") ||
      extractTag(block, "summary") ||
      extractTag(block, "content:encoded") ||
      extractTag(block, "content");
    const snippet = stripHtml(rawDesc) || title;

    const rawDate =
      extractTag(block, "pubDate") ||
      extractTag(block, "published") ||
      extractTag(block, "updated");
    const parsedDate = rawDate ? new Date(decodeEntities(rawDate)) : new Date();
    const pubDate = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const creator = stripHtml(
      extractTag(block, "source") ||
        extractTag(block, "dc:creator") ||
        extractTag(block, "author")
    );

    entries.push({
      title,
      link,
      snippet: snippet.slice(0, 800),
      pubDate,
      creator: creator || undefined,
      imageUrl: extractImageUrl(block),
    });
  }

  return entries;
}

function buildGoogleNewsRssUrl(query: string, language: "es" | "en"): string {
  const encoded = encodeURIComponent(query);
  if (language === "es") {
    return `https://news.google.com/rss/search?q=${encoded}&hl=es-419&gl=CO&ceid=CO:es-419`;
  }
  return `https://news.google.com/rss/search?q=${encoded}&hl=en-US&gl=US&ceid=US:en`;
}

async function fetchRssFeed(
  url: string,
  sourceName: string,
  sourceType: NewsSource["type"],
  language: "es" | "en",
  limit = 6
): Promise<RawNewsItem[]> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    headers: {
      "User-Agent": "ChismesBeautyBot/1.0 (+https://chismes.beauty)",
      Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} al consultar ${url}`);
  }

  const xml = await response.text();
  const entries = parseXmlFeed(xml, limit);

  return entries.map((entry) => ({
    title: entry.title,
    snippet: entry.snippet,
    url: normalizeUrl(entry.link),
    sourceName: entry.creator ? `${sourceName} (${entry.creator})` : sourceName,
    publishedAt: entry.pubDate,
    imageUrl: entry.imageUrl,
    sourceType,
    language,
  }));
}

async function fetchRedditSubreddit(subredditInput: string): Promise<RawNewsItem[]> {
  const cleanSub = subredditInput.replace(/^r\//i, "").trim();
  const jsonUrl = `https://www.reddit.com/r/${cleanSub}/hot.json?limit=10`;

  try {
    const response = await fetch(jsonUrl, {
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent": "ChismesBeautyBot/1.0 (beauty news aggregator)",
      },
    });

    if (response.ok) {
      const json = (await response.json()) as {
        data?: {
          children?: Array<{
            data?: {
              title?: string;
              selftext?: string;
              permalink?: string;
              created_utc?: number;
              stickied?: boolean;
              thumbnail?: string;
              author?: string;
              url_overridden_by_dest?: string;
              preview?: {
                images?: Array<{
                  source?: { url?: string };
                }>;
              };
            };
          }>;
        };
      };

      const posts = json.data?.children ?? [];
      const items: RawNewsItem[] = [];

      for (const child of posts) {
        const post = child.data;
        if (!post || post.stickied || !post.title || !post.permalink) continue;

        const previewUrl = post.preview?.images?.[0]?.source?.url
          ? decodeEntities(post.preview.images[0].source.url)
          : null;
        const directImage =
          post.url_overridden_by_dest &&
          /\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(post.url_overridden_by_dest)
            ? post.url_overridden_by_dest
            : null;
        const thumb =
          previewUrl ||
          directImage ||
          (post.thumbnail && post.thumbnail.startsWith("http") ? post.thumbnail : null);

        items.push({
          title: post.title.trim(),
          snippet:
            stripHtml(post.selftext).slice(0, 800) ||
            `Discusión viral en Reddit r/${cleanSub} por u/${post.author ?? "anon"}.`,
          url: normalizeUrl(`https://www.reddit.com${post.permalink}`),
          sourceName: `Reddit r/${cleanSub}`,
          publishedAt: post.created_utc
            ? new Date(post.created_utc * 1000).toISOString()
            : new Date().toISOString(),
          imageUrl: thumb,
          sourceType: "reddit",
          language: "en",
        });

        if (items.length >= 6) break;
      }

      if (items.length > 0) return items;
    }
  } catch {
    // Fallback to Reddit RSS below
  }

  return fetchRssFeed(
    `https://www.reddit.com/r/${cleanSub}/.rss`,
    `Reddit r/${cleanSub}`,
    "reddit",
    "en",
    6
  );
}

function buildBrandBatchQueries(brands: MonitoredBrand[]): Array<{
  name: string;
  query: string;
  language: "es" | "en";
}> {
  const latam = brands.filter((b) => b.enabled && b.region === "LATAM").map((b) => b.name);
  const global = brands.filter((b) => b.enabled && b.region === "Global").map((b) => b.name);
  const batches: Array<{ name: string; query: string; language: "es" | "en" }> = [];

  // Split LATAM/Colombian brands into focused groups of 5 for much higher recall
  for (let i = 0; i < latam.length; i += 5) {
    const chunk = latam.slice(i, i + 5);
    const q = chunk.map((b) => `"${b}"`).join(" OR ") + " (maquillaje OR skincare OR cabello OR belleza OR Colombia)";
    batches.push({
      name: `Google News: Marcas Colombia/LATAM #${Math.floor(i / 5) + 1}`,
      query: q,
      language: "es",
    });
  }

  if (global.length > 0) {
    const q = global.map((b) => `"${b}"`).join(" OR ") + " (beauty OR makeup OR skincare)";
    batches.push({
      name: "Google News: Marcas Globales",
      query: q,
      language: "en",
    });
  }

  return batches;
}

export interface FetchResult {
  items: RawNewsItem[];
  errors: string[];
}

export async function fetchAllEnabledSources(): Promise<FetchResult> {
  const [sources, brands] = await Promise.all([getSources(true), getBrands(true)]);
  const errors: string[] = [];
  const collected: RawNewsItem[] = [];
  const seenInBatch = new Set<string>();

  const addUnique = (list: RawNewsItem[]) => {
    for (const item of list) {
      const key = normalizeUrl(item.url);
      if (!seenInBatch.has(key)) {
        seenInBatch.add(key);
        collected.push(item);
      }
    }
  };

  const sourcePromises = sources.map(async (source) => {
    try {
      let items: RawNewsItem[] = [];
      const limit = source.language === "es" ? 8 : 5;
      if (source.type === "google_news") {
        const url = buildGoogleNewsRssUrl(source.url_or_query, source.language);
        items = await fetchRssFeed(url, source.name, "google_news", source.language, limit);
      } else if (source.type === "reddit") {
        items = await fetchRedditSubreddit(source.url_or_query);
      } else {
        items = await fetchRssFeed(
          source.url_or_query,
          source.name,
          "rss",
          source.language,
          limit
        );
      }
      await updateSourceLastFetched(source.id);
      addUnique(items);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`[${source.name}] ${msg}`);
    }
  });

  const brandBatches = buildBrandBatchQueries(brands);
  const brandPromises = brandBatches.map(async (batch) => {
    try {
      const url = buildGoogleNewsRssUrl(batch.query, batch.language);
      const limit = batch.language === "es" ? 8 : 5;
      const items = await fetchRssFeed(url, batch.name, "google_news", batch.language, limit);
      addUnique(items);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`[${batch.name}] ${msg}`);
    }
  });

  await Promise.allSettled([...sourcePromises, ...brandPromises]);

  // Prioritize Spanish / Colombian / LATAM news first so they get higher volume on every sync
  collected.sort((a, b) => {
    const aLocal = a.language === "es" ? 1 : 0;
    const bLocal = b.language === "es" ? 1 : 0;
    if (aLocal !== bLocal) return bLocal - aLocal;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });

  return { items: collected, errors };
}
