import { BEAUTY_CATEGORIES, BeautyCategory, RawNewsItem } from "./types";

export type AiMode = "ai-gemini" | "ai-openai" | "simulation";

export interface RewrittenArticleResult {
  relevant: boolean;
  reason?: string;
  title?: string;
  subtitle?: string;
  content?: string;
  category?: BeautyCategory;
  tags?: string[];
  isSimulated: boolean;
}

export function getActiveAiMode(): AiMode {
  if (process.env.SIMULATION_MODE?.toLowerCase() === "true") {
    return "simulation";
  }
  const preferred = process.env.AI_PROVIDER?.toLowerCase();
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY?.trim());

  if (preferred === "openai" && hasOpenAi) return "ai-openai";
  if (preferred === "gemini" && hasGemini) return "ai-gemini";
  if (hasGemini) return "ai-gemini";
  if (hasOpenAi) return "ai-openai";
  return "simulation";
}

function buildEditorialPrompt(item: RawNewsItem, monitoredBrands: string[]): string {
  return `Eres el editor jefe de la sección de belleza, tendencias y cultura digital de un periódico serio pero ágil (estilo editorial de El Colombiano).

Analiza la siguiente noticia o hilo extraído de una fuente externa y devuelve ÚNICAMENTE un objeto JSON válido.

NOTICIA ORIGINAL:
- Título: ${item.title}
- Fuente: ${item.sourceName}
- URL: ${item.url}
- Idioma original: ${item.language}
- Extracto: ${item.snippet}

MARCAS MONITOREADAS PRIORITARIAS:
${monitoredBrands.join(", ")}

REGLAS ESTRICTAS:
1. Relevancia: Evalúa si el contenido trata realmente sobre la industria beauty (maquillaje, skincare, cuidado capilar, fragancias, lanzamientos cosméticos, o polémicas/chismes/acusaciones de plagio de marcas o influencers de belleza). Si NO es relevante (por ejemplo, política sin relación, deportes, spam, ofertas genéricas), responde:
   {"relevant": false, "reason": "explicación breve"}
2. Si SÍ es relevante:
   - Traduce al español (si está en inglés) y redacta un artículo 100% original con tono periodístico serio, claro y ágil.
   - "title": Titular llamativo, informativo y periodístico (máximo 110 caracteres).
   - "subtitle": Bajada o subtítulo que amplíe el contexto en una oración (máximo 180 caracteres).
   - "paragraphs": Arreglo de 3 a 4 párrafos bien redactados. En el último párrafo cita explícitamente a la fuente original (${item.sourceName}).
   - "category": Debe ser EXACTAMENTE una de estas opciones: ${BEAUTY_CATEGORIES.join(" | ")}.
   - "tags": Arreglo de strings con los nombres de las marcas mencionadas (usa los nombres exactos de la lista prioritaria si aparecen, y máximo 5 etiquetas relevantes).

Formato JSON esperado cuando relevant=true:
{
  "relevant": true,
  "title": "...",
  "subtitle": "...",
  "paragraphs": ["...", "...", "..."],
  "category": "...",
  "tags": ["..."]
}`;
}

function sanitizeCategory(rawCategory: string | undefined): BeautyCategory {
  if (!rawCategory) return "Internacionales";
  const match = BEAUTY_CATEGORIES.find(
    (c) => c.toLowerCase() === rawCategory.trim().toLowerCase()
  );
  return match ?? "Internacionales";
}

function parseAiJson(rawText: string, item: RawNewsItem): RewrittenArticleResult {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  const parsed = JSON.parse(cleaned) as {
    relevant?: boolean;
    reason?: string;
    title?: string;
    subtitle?: string;
    paragraphs?: string[];
    content?: string;
    category?: string;
    tags?: string[];
  };

  if (!parsed.relevant) {
    return {
      relevant: false,
      reason: parsed.reason || "Descartado por la IA por baja relevancia beauty.",
      isSimulated: false,
    };
  }

  const body = Array.isArray(parsed.paragraphs)
    ? parsed.paragraphs.map((p) => p.trim()).filter(Boolean).join("\n\n")
    : String(parsed.content || item.snippet);

  return {
    relevant: true,
    title: String(parsed.title || item.title).trim(),
    subtitle: String(
      parsed.subtitle || `Reporte basado en información difundida por ${item.sourceName}.`
    ).trim(),
    content: body,
    category: sanitizeCategory(parsed.category),
    tags: Array.isArray(parsed.tags)
      ? parsed.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 6)
      : [],
    isSimulated: false,
  };
}

async function callGemini(prompt: string, item: RawNewsItem): Promise<RewrittenArticleResult> {
  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const res = await fetch(endpoint, {
    method: "POST",
    signal: AbortSignal.timeout(20000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini API devolvió una respuesta vacía.");
  }

  return parseAiJson(text, item);
}

async function callOpenAi(prompt: string, item: RawNewsItem): Promise<RewrittenArticleResult> {
  const apiKey = process.env.OPENAI_API_KEY!.trim();
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(20000),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "Responde únicamente con JSON válido.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("OpenAI API devolvió una respuesta vacía.");
  }

  return parseAiJson(text, item);
}

const BEAUTY_KEYWORDS = [
  "maquillaje",
  "makeup",
  "skincare",
  "piel",
  "skin",
  "labial",
  "lipstick",
  "lip",
  "rubor",
  "blush",
  "serum",
  "sérum",
  "capilar",
  "hair",
  "pelo",
  "cabello",
  "shampoo",
  "mascarilla",
  "cosmético",
  "cosmetic",
  "beauty",
  "belleza",
  "sephora",
  "ulta",
  "polémica",
  "drama",
  "controversy",
  "plagio",
  "dupes",
  "dupe",
  "influencer",
  "lanzamiento",
  "launch",
  "perfume",
  "fragancia",
  "base",
  "foundation",
  "concealer",
  "corrector",
  "mascara",
  "pestañas",
];

function simulateRewrite(
  item: RawNewsItem,
  monitoredBrands: string[]
): RewrittenArticleResult {
  const haystack = `${item.title} ${item.snippet}`.toLowerCase();

  const matchedBrands = monitoredBrands.filter((brand) =>
    haystack.includes(brand.toLowerCase())
  );
  const hasBeautyKeyword = BEAUTY_KEYWORDS.some((kw) => haystack.includes(kw));

  if (!hasBeautyKeyword && matchedBrands.length === 0) {
    return {
      relevant: false,
      reason: "Modo Simulación: sin coincidencias con palabras clave o marcas beauty.",
      isSimulated: true,
    };
  }

  let category: BeautyCategory = "Internacionales";
  if (
    /polémica|drama|controversy|plagio|acusaci|cancel|scandal|boycott|reddit/i.test(
      haystack
    )
  ) {
    category = "Polémicas y Chismes";
  } else if (/atenea|trendy|montoc|ruby rose|natura|yuya|colombia|latam/i.test(haystack)) {
    category = "Marcas LATAM";
  } else if (/olaplex|k18|capilar|cabello|pelo|hair|shampoo/i.test(haystack)) {
    category = "Cuidado Capilar";
  } else if (/skincare|piel|serum|sérum|retinol|protector|hidratante/i.test(haystack)) {
    category = "Skincare";
  } else if (/lanzamiento|launch|nueva colección|new collection|edición limitada/i.test(haystack)) {
    category = "Lanzamientos";
  } else if (/maquillaje|makeup|labial|rubor|blush|base|foundation/i.test(haystack)) {
    category = "Maquillaje";
  }

  const brandContext =
    matchedBrands.length > 0
      ? ` con foco en ${matchedBrands.join(", ")}`
      : " en el sector cosmético";

  const title =
    item.language === "es"
      ? item.title.slice(0, 110)
      : `[Radar Beauty] ${item.title.slice(0, 95)}`;

  const subtitle = `Actualización editorial${brandContext}, recogida a partir de reportes publicados en ${item.sourceName}.`;

  const cleanSnippet = item.snippet.slice(0, 420);
  const content = [
    `La conversación en torno a la industria de la belleza suma un nuevo capítulo tras el reporte titulado "${item.title}", que ha despertado interés entre consumidoras y analistas del mercado${brandContext}.`,
    `Según el resumen preliminar difundido por la fuente original: "${cleanSnippet}${
      item.snippet.length > 420 ? "..." : ""
    }". El seguimiento automático detectó este tema dentro de la categoría ${category} por su impacto en tendencias y conversación digital.`,
    `Nota generada en Modo Simulación (sin clave de API de IA activa) tomando como referencia la publicación original de ${item.sourceName}. Para obtener traducción literaria y redacción periodística completa con IA generativa, configura GEMINI_API_KEY u OPENAI_API_KEY en tu archivo .env.local.`,
  ].join("\n\n");

  const tags =
    matchedBrands.length > 0
      ? matchedBrands.slice(0, 5)
      : [category, item.sourceType === "reddit" ? "Comunidad Reddit" : "Tendencias"];

  return {
    relevant: true,
    title,
    subtitle,
    content,
    category,
    tags,
    isSimulated: true,
  };
}

export async function rewriteNewsItem(
  item: RawNewsItem,
  monitoredBrands: string[]
): Promise<RewrittenArticleResult> {
  const mode = getActiveAiMode();

  if (mode === "simulation") {
    return simulateRewrite(item, monitoredBrands);
  }

  const prompt = buildEditorialPrompt(item, monitoredBrands);

  try {
    if (mode === "ai-gemini") {
      return await callGemini(prompt, item);
    }
    return await callOpenAi(prompt, item);
  } catch (err) {
    console.warn("[AI Rewriter] Fallback a simulación por error en API:", err);
    return simulateRewrite(item, monitoredBrands);
  }
}
