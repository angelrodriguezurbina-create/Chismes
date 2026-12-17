import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync as DatabaseSyncType } from "node:sqlite";
import { isSupabaseConfigured, supabaseFetch } from "./supabase";
import {
  Article,
  BEAUTY_CATEGORIES,
  BeautyCategory,
  MonitoredBrand,
  NewsSource,
  SourceType,
  SyncLog,
  SyncLogItemDetail,
} from "./types";

const globalForDb = globalThis as unknown as {
  __chismesDb?: DatabaseSyncType;
  __chismesDbInitialized?: boolean;
};

export function getDatabaseMode(): "supabase" | "sqlite" {
  return isSupabaseConfigured() ? "supabase" : "sqlite";
}

function getDbPath(): string {
  const configured = process.env.DATABASE_PATH?.trim();
  if (configured) {
    return path.isAbsolute(configured)
      ? configured
      : path.join(process.cwd(), configured);
  }
  return path.join(process.cwd(), "data", "chismes.db");
}

function getSqliteDb(): DatabaseSyncType {
  if (!globalForDb.__chismesDb) {
    // Dynamic require so Next.js doesn't fail if Supabase is used on serverless
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
    const dbPath = getDbPath();
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    globalForDb.__chismesDb = new DatabaseSync(dbPath);
    globalForDb.__chismesDb.exec("PRAGMA journal_mode = WAL;");
  }

  if (!globalForDb.__chismesDbInitialized) {
    initSqliteSchema(globalForDb.__chismesDb);
    seedSqliteDefaults(globalForDb.__chismesDb);
    ensureColombianCoverage(globalForDb.__chismesDb);
    globalForDb.__chismesDbInitialized = true;
  }

  return globalForDb.__chismesDb;
}

function initSqliteSchema(db: DatabaseSyncType) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL,
      tags TEXT NOT NULL DEFAULT '[]',
      source_name TEXT NOT NULL,
      original_url TEXT UNIQUE NOT NULL,
      image_url TEXT,
      is_simulated INTEGER NOT NULL DEFAULT 0,
      published_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_articles_published_at ON articles(published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category);

    CREATE TABLE IF NOT EXISTS sources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      url_or_query TEXT UNIQUE NOT NULL,
      language TEXT NOT NULL DEFAULT 'es',
      enabled INTEGER NOT NULL DEFAULT 1,
      last_fetched_at TEXT
    );

    CREATE TABLE IF NOT EXISTS brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      region TEXT NOT NULL DEFAULT 'Global',
      enabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS sync_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      trigger_type TEXT NOT NULL,
      mode TEXT NOT NULL,
      items_found INTEGER NOT NULL DEFAULT 0,
      items_published INTEGER NOT NULL DEFAULT 0,
      items_skipped_duplicate INTEGER NOT NULL DEFAULT 0,
      items_skipped_irrelevant INTEGER NOT NULL DEFAULT 0,
      details TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'running',
      error_message TEXT
    );
  `);
}

function seedSqliteDefaults(db: DatabaseSyncType) {
  const sourceCount = Number(
    (db.prepare("SELECT COUNT(*) as c FROM sources").get() as { c: number }).c
  );
  if (sourceCount === 0) {
    const insertSource = db.prepare(
      "INSERT OR IGNORE INTO sources (name, type, url_or_query, language, enabled) VALUES (?, ?, ?, ?, 1)"
    );
    const defaultSources: Array<[string, SourceType, string, "es" | "en"]> = [
      ["Google News: Polémica Maquillaje", "google_news", "polémica maquillaje", "es"],
      ["Google News: Lanzamiento Skincare", "google_news", "lanzamiento skincare", "es"],
      ["Google News: Beauty Drama", "google_news", "beauty drama", "en"],
      ["Google News: Makeup Controversy", "google_news", "makeup controversy", "en"],
      ["Reddit r/BeautyGuruChatter", "reddit", "BeautyGuruChatter", "en"],
      ["Reddit r/MakeupAddiction", "reddit", "MakeupAddiction", "en"],
      ["Allure Magazine RSS", "rss", "https://www.allure.com/feed/rss", "en"],
      ["Byrdie Beauty RSS", "rss", "https://www.byrdie.com/feeds/all", "en"],
    ];
    for (const row of defaultSources) {
      insertSource.run(...row);
    }
  }

  const brandCount = Number(
    (db.prepare("SELECT COUNT(*) as c FROM brands").get() as { c: number }).c
  );
  if (brandCount === 0) {
    const insertBrand = db.prepare(
      "INSERT OR IGNORE INTO brands (name, region, enabled) VALUES (?, ?, 1)"
    );
    const defaultBrands: Array<[string, "LATAM" | "Global"]> = [
      ["Rare Beauty", "Global"],
      ["Rhode", "Global"],
      ["Fenty Beauty", "Global"],
      ["Dior Beauty", "Global"],
      ["Olaplex", "Global"],
      ["K18", "Global"],
      ["Atenea", "LATAM"],
      ["Trendy", "LATAM"],
      ["Montoc", "LATAM"],
      ["Ruby Rose", "LATAM"],
      ["Natura", "LATAM"],
      ["Yuya", "LATAM"],
    ];
    for (const row of defaultBrands) {
      insertBrand.run(...row);
    }
  }

  const articleCount = Number(
    (db.prepare("SELECT COUNT(*) as c FROM articles").get() as { c: number }).c
  );
  if (articleCount === 0) {
    const now = Date.now();
    const seedArticles: Array<Omit<Article, "id" | "created_at">> = [
      {
        slug: "rhode-hailey-bieber-debate-formulas-viral-redes",
        title: "Rhode bajo la lupa: el debate en redes por la textura de sus nuevos bálsamos labiales",
        subtitle:
          "Consumidoras en TikTok y Reddit comparan los lotes recientes de la marca de Hailey Bieber, mientras expertos en formulación explican qué causa la cristalización.",
        content:
          "Una nueva conversación ha ganado fuerza en las comunidades digitales de belleza luego de que decenas de usuarias compartieran videos sobre cambios de textura en los péptidos labiales de Rhode. La discusión, que inició en hilos de r/BeautyGuruChatter, acumuló miles de comentarios en menos de 48 horas.\n\nQuímicos cosméticos consultados en redes explicaron que las variaciones térmicas durante el transporte pueden alterar temporalmente la uniformidad de ciertos aceites vegetales y ceras en fórmulas sin conservantes pesados.\n\nHasta el momento, la firma mantiene su posicionamiento de lanzamiento como uno de los más rentables del segmento de skincare híbrido, aunque la conversación reabre el debate sobre el control de calidad en marcas impulsadas por celebridades.",
        category: "Polémicas y Chismes",
        tags: ["Rhode", "Skincare"],
        source_name: "Edición Inicial (Simulación)",
        original_url: "https://chismes.local/seed/rhode-debate-labiales",
        image_url: null,
        is_simulated: true,
        published_at: new Date(now - 1000 * 60 * 35).toISOString(),
      },
      {
        slug: "atenea-y-trendy-impulsan-nueva-ola-maquillaje-latam",
        title: "Atenea y Trendy marcan el ritmo del maquillaje colombiano con lanzamientos de alto pigmento",
        subtitle:
          "Las casas cosméticas nacionales amplían su catálogo de rubores líquidos y correctores hidratantes para competir frente a gigantes internacionales.",
        content:
          "El mercado de belleza en América Latina atraviesa un momento de consolidación para las marcas locales. Atenea y Trendy han captado la atención de maquilladores profesionales y creadores de contenido con nuevas líneas pensadas para climas húmedos y subtonos cálidos.\n\nSegún reseñas recientes de consumidoras, el atractivo principal radica en la relación entre desempeño de larga duración y precios accesibles frente a marcas importadas como Dior Beauty o Rare Beauty.\n\nAnalistas del sector destacan que firmas como Montoc, Ruby Rose, Natura y Yuya también fortalecen su presencia regional apostando por fórmulas veganas y empaques recargables.",
        category: "Marcas LATAM",
        tags: ["Atenea", "Trendy", "Montoc", "Ruby Rose", "Natura", "Yuya"],
        source_name: "Edición Inicial (Simulación)",
        original_url: "https://chismes.local/seed/atenea-trendy-latam",
        image_url: null,
        is_simulated: true,
        published_at: new Date(now - 1000 * 60 * 120).toISOString(),
      },
      {
        slug: "olaplex-vs-k18-competencia-reparacion-capilar-molecular",
        title: "Olaplex y K18 intensifican la batalla por el liderazgo en reparación capilar molecular",
        subtitle:
          "Salones profesionales y reseñas especializadas comparan resultados en cabello decolorado mientras ambas marcas presentan formatos optimizados.",
        content:
          "El cuidado capilar de grado clínico continúa siendo una de las categorías de mayor crecimiento en la industria cosmética. En el centro de la conversación se mantienen Olaplex y K18, dos propuestas que abordan el daño estructural desde tecnologías distintas.\n\nMientras estilistas destacan la rapidez de aplicación de los péptidos biomiméticos en rutina exprés, otros profesionales defienden los protocolos multi-paso tradicionales en procesos de decoloración extrema.\n\nLa competencia ha impulsado a ambas firmas a educar con mayor rigor sobre el uso adecuado de proteínas y enlaces disulfuro para evitar la saturación de la fibra capilar.",
        category: "Cuidado Capilar",
        tags: ["Olaplex", "K18"],
        source_name: "Edición Inicial (Simulación)",
        original_url: "https://chismes.local/seed/olaplex-k18-capilar",
        image_url: null,
        is_simulated: true,
        published_at: new Date(now - 1000 * 60 * 240).toISOString(),
      },
      {
        slug: "fenty-beauty-rare-beauty-tendencia-rubores-luminosos",
        title: "Fenty Beauty y Rare Beauty redefinen la categoría de rubores con acabados efecto segunda piel",
        subtitle:
          "Los lanzamientos globales apuestan por texturas crema-polvo que resisten jornadas largas sin perder luminosidad natural.",
        content:
          "La estética del rostro fresco y luminoso sigue desplazando a los acabados completamente mates en las pasarelas y en el consumo diario. Tanto Rare Beauty como Fenty Beauty han capitalizado este giro con fórmulas modulables de alta pigmentación.\n\nMaquilladores editoriales señalan que la clave del éxito está en la versatilidad de aplicación con brocha o dedos, permitiendo transiciones rápidas del día a la noche.\n\nEn paralelo, casas de lujo como Dior Beauty mantienen su apuesta por polvos iluminadores micro-molidos que complementan esta tendencia global.",
        category: "Maquillaje",
        tags: ["Fenty Beauty", "Rare Beauty", "Dior Beauty"],
        source_name: "Edición Inicial (Simulación)",
        original_url: "https://chismes.local/seed/fenty-rare-rubores",
        image_url: null,
        is_simulated: true,
        published_at: new Date(now - 1000 * 60 * 360).toISOString(),
      },
    ];

    for (const art of seedArticles) {
      insertArticleSqlite(art, db);
    }
  }
}

function ensureColombianCoverage(db: DatabaseSyncType) {
  const insertSource = db.prepare(
    "INSERT OR IGNORE INTO sources (name, type, url_or_query, language, enabled) VALUES (?, ?, ?, ?, 1)"
  );
  const colombianSources: Array<[string, SourceType, string, "es" | "en"]> = [
    [
      "Google News CO: Maquillaje Colombia",
      "google_news",
      "maquillaje Colombia marca lanzamiento",
      "es",
    ],
    [
      "Google News CO: Skincare Colombia",
      "google_news",
      "skincare Colombia cosméticos belleza",
      "es",
    ],
    [
      "Google News CO: Polémica Beauty Colombia",
      "google_news",
      "polémica maquillaje OR skincare Colombia",
      "es",
    ],
    [
      "Google News CO: Capilar Colombia",
      "google_news",
      "Kaba OR Milagros OR Pócima OR D'Luchi cabello Colombia",
      "es",
    ],
    [
      "Google News CO: Casas Cosméticas CO",
      "google_news",
      '"Vogue Cosméticos" OR "Samy Cosmetics" OR "Atenea" OR "Trendy" OR "Montoc" OR "Ani-K" maquillaje',
      "es",
    ],
    [
      "Google News CO: Industria Cosmética ANDI/LATAM",
      "google_news",
      "industria cosmética belleza Colombia marcas locales",
      "es",
    ],
  ];
  for (const row of colombianSources) {
    insertSource.run(...row);
  }

  const insertBrand = db.prepare(
    "INSERT OR IGNORE INTO brands (name, region, enabled) VALUES (?, ?, 1)"
  );
  const colombianBrands: Array<[string, "LATAM" | "Global"]> = [
    ["Vogue Cosméticos", "LATAM"],
    ["Samy Cosmetics", "LATAM"],
    ["Dolce Bella", "LATAM"],
    ["Ani-K", "LATAM"],
    ["Ame Cosméticos", "LATAM"],
    ["Raquel Cosméticos", "LATAM"],
    ["Kaba", "LATAM"],
    ["Milagros", "LATAM"],
    ["Pócima", "LATAM"],
    ["D'Luchi", "LATAM"],
    ["Yanbal", "LATAM"],
    ["Ésika", "LATAM"],
    ["Cyzone", "LATAM"],
    ["L'Bel", "LATAM"],
  ];
  for (const row of colombianBrands) {
    insertBrand.run(...row);
  }
}

export function normalizeUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    parsed.hash = "";
    for (const param of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "oc"]) {
      parsed.searchParams.delete(param);
    }
    return parsed.toString();
  } catch {
    return rawUrl.trim();
  }
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function rowToArticle(row: Record<string, unknown>): Article {
  let parsedTags: string[] = [];
  if (Array.isArray(row.tags)) {
    parsedTags = row.tags.map(String);
  } else {
    try {
      parsedTags = JSON.parse(String(row.tags || "[]"));
    } catch {
      parsedTags = [];
    }
  }
  const cat = String(row.category);
  const validCategory = (BEAUTY_CATEGORIES as readonly string[]).includes(cat)
    ? (cat as BeautyCategory)
    : "Internacionales";

  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    subtitle: String(row.subtitle),
    content: String(row.content),
    category: validCategory,
    tags: Array.isArray(parsedTags) ? parsedTags.map(String) : [],
    source_name: String(row.source_name),
    original_url: String(row.original_url),
    image_url: row.image_url ? String(row.image_url) : null,
    is_simulated: Boolean(row.is_simulated),
    published_at: String(row.published_at),
    created_at: String(row.created_at),
  };
}

function insertArticleSqlite(
  article: Omit<Article, "id" | "created_at">,
  db: DatabaseSyncType
): Article | null {
  const normalizedUrl = normalizeUrl(article.original_url);
  const existing = db
    .prepare("SELECT id FROM articles WHERE original_url = ? LIMIT 1")
    .get(normalizedUrl);
  if (existing) return null;

  const baseSlug = slugify(article.slug || article.title) || `noticia-${Date.now()}`;
  let finalSlug = baseSlug;
  let counter = 1;
  while (db.prepare("SELECT id FROM articles WHERE slug = ? LIMIT 1").get(finalSlug)) {
    finalSlug = `${baseSlug}-${counter++}`;
  }

  const res = db
    .prepare(`
      INSERT INTO articles (
        slug, title, subtitle, content, category, tags, source_name, original_url, image_url, is_simulated, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      finalSlug,
      article.title,
      article.subtitle,
      article.content,
      article.category,
      JSON.stringify(article.tags),
      article.source_name,
      normalizedUrl,
      article.image_url ?? null,
      article.is_simulated ? 1 : 0,
      article.published_at
    );

  const inserted = db
    .prepare("SELECT * FROM articles WHERE id = ?")
    .get(Number(res.lastInsertRowid));
  return inserted ? rowToArticle(inserted) : null;
}

export async function articleExistsByUrl(url: string): Promise<boolean> {
  const normalized = normalizeUrl(url);
  if (isSupabaseConfigured()) {
    const rows = await supabaseFetch<Array<{ id: number }>>(
      `articles?select=id&original_url=eq.${encodeURIComponent(normalized)}&limit=1`
    );
    return rows.length > 0;
  }

  const db = getSqliteDb();
  const row = db
    .prepare("SELECT id FROM articles WHERE original_url = ? LIMIT 1")
    .get(normalized);
  return Boolean(row);
}

export async function insertArticle(
  article: Omit<Article, "id" | "created_at">
): Promise<Article | null> {
  if (isSupabaseConfigured()) {
    const normalizedUrl = normalizeUrl(article.original_url);
    if (await articleExistsByUrl(normalizedUrl)) {
      return null;
    }

    const baseSlug = slugify(article.slug || article.title) || `noticia-${Date.now()}`;
    let finalSlug = baseSlug;
    let counter = 1;
    while (true) {
      const existing = await supabaseFetch<Array<{ id: number }>>(
        `articles?select=id&slug=eq.${encodeURIComponent(finalSlug)}&limit=1`
      );
      if (existing.length === 0) break;
      finalSlug = `${baseSlug}-${counter++}`;
    }

    const inserted = await supabaseFetch<Array<Record<string, unknown>>>("articles", {
      method: "POST",
      prefer: "return=representation",
      body: {
        slug: finalSlug,
        title: article.title,
        subtitle: article.subtitle,
        content: article.content,
        category: article.category,
        tags: article.tags,
        source_name: article.source_name,
        original_url: normalizedUrl,
        image_url: article.image_url ?? null,
        is_simulated: article.is_simulated,
        published_at: article.published_at,
      },
    });
    return inserted[0] ? rowToArticle(inserted[0]) : null;
  }

  return insertArticleSqlite(article, getSqliteDb());
}

export async function getArticles(options?: {
  category?: string;
  tag?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<Article[]> {
  const limit = options?.limit ?? 30;
  const offset = options?.offset ?? 0;

  if (isSupabaseConfigured()) {
    const params: string[] = [
      "select=*",
      "order=published_at.desc,id.desc",
      `limit=${limit}`,
      `offset=${offset}`,
    ];

    if (options?.category && options.category !== "Todas") {
      params.push(`category=eq.${encodeURIComponent(options.category)}`);
    }

    if (options?.tag) {
      params.push(`tags=cs.${encodeURIComponent(JSON.stringify([options.tag]))}`);
    }

    if (options?.search) {
      const q = `*${options.search.replace(/[,()]/g, " ").trim()}*`;
      params.push(
        `or=(${encodeURIComponent(
          `title.ilike.${q},subtitle.ilike.${q},content.ilike.${q}`
        )})`
      );
    }

    const rows = await supabaseFetch<Array<Record<string, unknown>>>(
      `articles?${params.join("&")}`
    );
    return rows.map(rowToArticle);
  }

  const db = getSqliteDb();
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (options?.category && options.category !== "Todas") {
    conditions.push("category = ?");
    params.push(options.category);
  }

  if (options?.tag) {
    conditions.push("tags LIKE ?");
    params.push(`%${options.tag}%`);
  }

  if (options?.search) {
    conditions.push("(title LIKE ? OR subtitle LIKE ? OR content LIKE ? OR tags LIKE ?)");
    const q = `%${options.search}%`;
    params.push(q, q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const rows = db
    .prepare(
      `SELECT * FROM articles ${whereClause} ORDER BY datetime(published_at) DESC, id DESC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  return rows.map(rowToArticle);
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  if (isSupabaseConfigured()) {
    const rows = await supabaseFetch<Array<Record<string, unknown>>>(
      `articles?select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`
    );
    return rows[0] ? rowToArticle(rows[0]) : null;
  }

  const db = getSqliteDb();
  const row = db.prepare("SELECT * FROM articles WHERE slug = ? LIMIT 1").get(slug);
  return row ? rowToArticle(row) : null;
}

function rowToSource(row: Record<string, unknown>): NewsSource {
  return {
    id: Number(row.id),
    name: String(row.name),
    type: String(row.type) as SourceType,
    url_or_query: String(row.url_or_query),
    language: (String(row.language) === "en" ? "en" : "es") as "es" | "en",
    enabled: Boolean(row.enabled),
    last_fetched_at: row.last_fetched_at ? String(row.last_fetched_at) : null,
  };
}

export async function getSources(onlyEnabled = false): Promise<NewsSource[]> {
  if (isSupabaseConfigured()) {
    const filter = onlyEnabled ? "&enabled=eq.true" : "";
    const rows = await supabaseFetch<Array<Record<string, unknown>>>(
      `sources?select=*${filter}&order=id.asc`
    );
    return rows.map(rowToSource);
  }

  const db = getSqliteDb();
  const sql = onlyEnabled
    ? "SELECT * FROM sources WHERE enabled = 1 ORDER BY id ASC"
    : "SELECT * FROM sources ORDER BY id ASC";
  return db.prepare(sql).all().map(rowToSource);
}

export async function toggleSource(id: number, enabled: boolean): Promise<void> {
  if (isSupabaseConfigured()) {
    await supabaseFetch(`sources?id=eq.${id}`, {
      method: "PATCH",
      body: { enabled },
    });
    return;
  }

  const db = getSqliteDb();
  db.prepare("UPDATE sources SET enabled = ? WHERE id = ?").run(enabled ? 1 : 0, id);
}

export async function addSource(input: {
  name: string;
  type: SourceType;
  url_or_query: string;
  language: "es" | "en";
}): Promise<NewsSource> {
  if (isSupabaseConfigured()) {
    const rows = await supabaseFetch<Array<Record<string, unknown>>>("sources", {
      method: "POST",
      prefer: "return=representation",
      body: {
        name: input.name.trim(),
        type: input.type,
        url_or_query: input.url_or_query.trim(),
        language: input.language,
        enabled: true,
      },
    });
    return rowToSource(rows[0]);
  }

  const db = getSqliteDb();
  const res = db
    .prepare(
      "INSERT INTO sources (name, type, url_or_query, language, enabled) VALUES (?, ?, ?, ?, 1)"
    )
    .run(input.name.trim(), input.type, input.url_or_query.trim(), input.language);

  const row = db
    .prepare("SELECT * FROM sources WHERE id = ?")
    .get(Number(res.lastInsertRowid))!;
  return rowToSource(row);
}

export async function deleteSource(id: number): Promise<void> {
  if (isSupabaseConfigured()) {
    await supabaseFetch(`sources?id=eq.${id}`, { method: "DELETE" });
    return;
  }

  const db = getSqliteDb();
  db.prepare("DELETE FROM sources WHERE id = ?").run(id);
}

export async function updateSourceLastFetched(id: number): Promise<void> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    await supabaseFetch(`sources?id=eq.${id}`, {
      method: "PATCH",
      body: { last_fetched_at: now },
    });
    return;
  }

  const db = getSqliteDb();
  db.prepare("UPDATE sources SET last_fetched_at = ? WHERE id = ?").run(now, id);
}

function rowToBrand(row: Record<string, unknown>): MonitoredBrand {
  return {
    id: Number(row.id),
    name: String(row.name),
    region: String(row.region) === "LATAM" ? "LATAM" : "Global",
    enabled: Boolean(row.enabled),
  };
}

export async function getBrands(onlyEnabled = false): Promise<MonitoredBrand[]> {
  if (isSupabaseConfigured()) {
    const filter = onlyEnabled ? "&enabled=eq.true" : "";
    const rows = await supabaseFetch<Array<Record<string, unknown>>>(
      `brands?select=*${filter}&order=id.asc`
    );
    return rows.map(rowToBrand);
  }

  const db = getSqliteDb();
  const sql = onlyEnabled
    ? "SELECT * FROM brands WHERE enabled = 1 ORDER BY id ASC"
    : "SELECT * FROM brands ORDER BY id ASC";
  return db.prepare(sql).all().map(rowToBrand);
}

export async function toggleBrand(id: number, enabled: boolean): Promise<void> {
  if (isSupabaseConfigured()) {
    await supabaseFetch(`brands?id=eq.${id}`, {
      method: "PATCH",
      body: { enabled },
    });
    return;
  }

  const db = getSqliteDb();
  db.prepare("UPDATE brands SET enabled = ? WHERE id = ?").run(enabled ? 1 : 0, id);
}

export async function addBrand(
  name: string,
  region: "LATAM" | "Global"
): Promise<MonitoredBrand> {
  if (isSupabaseConfigured()) {
    const rows = await supabaseFetch<Array<Record<string, unknown>>>("brands", {
      method: "POST",
      prefer: "return=representation",
      body: { name: name.trim(), region, enabled: true },
    });
    return rowToBrand(rows[0]);
  }

  const db = getSqliteDb();
  const res = db
    .prepare("INSERT INTO brands (name, region, enabled) VALUES (?, ?, 1)")
    .run(name.trim(), region);
  const row = db
    .prepare("SELECT * FROM brands WHERE id = ?")
    .get(Number(res.lastInsertRowid))!;
  return rowToBrand(row);
}

export async function createSyncLog(
  triggerType: "manual" | "cron" | "startup",
  mode: "ai-gemini" | "ai-openai" | "simulation"
): Promise<number> {
  const startedAt = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const rows = await supabaseFetch<Array<{ id: number }>>("sync_logs", {
      method: "POST",
      prefer: "return=representation",
      body: {
        started_at: startedAt,
        trigger_type: triggerType,
        mode,
        status: "running",
      },
    });
    return Number(rows[0].id);
  }

  const db = getSqliteDb();
  const res = db
    .prepare(
      `INSERT INTO sync_logs (started_at, trigger_type, mode, status) VALUES (?, ?, ?, 'running')`
    )
    .run(startedAt, triggerType, mode);
  return Number(res.lastInsertRowid);
}

export async function finishSyncLog(
  id: number,
  data: {
    items_found: number;
    items_published: number;
    items_skipped_duplicate: number;
    items_skipped_irrelevant: number;
    details: SyncLogItemDetail[];
    status: "success" | "partial" | "error";
    error_message?: string | null;
  }
): Promise<void> {
  const finishedAt = new Date().toISOString();
  if (isSupabaseConfigured()) {
    await supabaseFetch(`sync_logs?id=eq.${id}`, {
      method: "PATCH",
      body: {
        finished_at: finishedAt,
        items_found: data.items_found,
        items_published: data.items_published,
        items_skipped_duplicate: data.items_skipped_duplicate,
        items_skipped_irrelevant: data.items_skipped_irrelevant,
        details: data.details,
        status: data.status,
        error_message: data.error_message ?? null,
      },
    });
    return;
  }

  const db = getSqliteDb();
  db.prepare(
    `UPDATE sync_logs
     SET finished_at = ?,
         items_found = ?,
         items_published = ?,
         items_skipped_duplicate = ?,
         items_skipped_irrelevant = ?,
         details = ?,
         status = ?,
         error_message = ?
     WHERE id = ?`
  ).run(
    finishedAt,
    data.items_found,
    data.items_published,
    data.items_skipped_duplicate,
    data.items_skipped_irrelevant,
    JSON.stringify(data.details),
    data.status,
    data.error_message ?? null,
    id
  );
}

function rowToSyncLog(row: Record<string, unknown>): SyncLog {
  let details: SyncLogItemDetail[] = [];
  if (Array.isArray(row.details)) {
    details = row.details as SyncLogItemDetail[];
  } else {
    try {
      details = JSON.parse(String(row.details || "[]"));
    } catch {
      details = [];
    }
  }
  return {
    id: Number(row.id),
    started_at: String(row.started_at),
    finished_at: row.finished_at ? String(row.finished_at) : null,
    trigger_type: String(row.trigger_type) as SyncLog["trigger_type"],
    mode: String(row.mode) as SyncLog["mode"],
    items_found: Number(row.items_found),
    items_published: Number(row.items_published),
    items_skipped_duplicate: Number(row.items_skipped_duplicate),
    items_skipped_irrelevant: Number(row.items_skipped_irrelevant),
    details,
    status: String(row.status) as SyncLog["status"],
    error_message: row.error_message ? String(row.error_message) : null,
  };
}

export async function getSyncLogs(limit = 20): Promise<SyncLog[]> {
  if (isSupabaseConfigured()) {
    const rows = await supabaseFetch<Array<Record<string, unknown>>>(
      `sync_logs?select=*&order=id.desc&limit=${limit}`
    );
    return rows.map(rowToSyncLog);
  }

  const db = getSqliteDb();
  const rows = db
    .prepare("SELECT * FROM sync_logs ORDER BY id DESC LIMIT ?")
    .all(limit);

  return rows.map(rowToSyncLog);
}
