export const BEAUTY_CATEGORIES = [
  "Maquillaje",
  "Skincare",
  "Cuidado Capilar",
  "Polémicas y Chismes",
  "Lanzamientos",
  "Marcas LATAM",
  "Internacionales",
] as const;

export type BeautyCategory = (typeof BEAUTY_CATEGORIES)[number];

export interface Article {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  content: string;
  category: BeautyCategory;
  tags: string[];
  source_name: string;
  original_url: string;
  image_url: string | null;
  is_simulated: boolean;
  published_at: string;
  created_at: string;
}

export type SourceType = "google_news" | "reddit" | "rss";

export interface NewsSource {
  id: number;
  name: string;
  type: SourceType;
  url_or_query: string;
  language: "es" | "en";
  enabled: boolean;
  last_fetched_at: string | null;
}

export interface MonitoredBrand {
  id: number;
  name: string;
  region: "LATAM" | "Global";
  enabled: boolean;
}

export interface SyncLogItemDetail {
  title: string;
  source: string;
  url: string;
  outcome: "published" | "duplicate" | "irrelevant" | "error";
  reason?: string;
  category?: string;
}

export interface SyncLog {
  id: number;
  started_at: string;
  finished_at: string | null;
  trigger_type: "manual" | "cron" | "startup";
  mode: "ai-gemini" | "ai-openai" | "simulation";
  items_found: number;
  items_published: number;
  items_skipped_duplicate: number;
  items_skipped_irrelevant: number;
  details: SyncLogItemDetail[];
  status: "running" | "success" | "partial" | "error";
  error_message: string | null;
}

export interface RawNewsItem {
  title: string;
  snippet: string;
  url: string;
  sourceName: string;
  publishedAt: string;
  imageUrl?: string | null;
  sourceType: SourceType;
  language: "es" | "en";
}
