import { NextRequest, NextResponse } from "next/server";
import { rewriteNewsItem } from "@/lib/ai-rewriter";
import { getBrands, insertArticle, slugify } from "@/lib/db";
import { fetchOgImage } from "@/lib/fetcher";
import { BEAUTY_CATEGORIES, BeautyCategory } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      rawText?: string;
      sourceName?: string;
      referenceUrl?: string;
      imageUrl?: string;
      categoryHint?: string;
    };

    const rawText = body.rawText?.trim();
    if (!rawText || rawText.length < 15) {
      return NextResponse.json(
        { ok: false, error: "Pega al menos un párrafo o resumen de la noticia." },
        { status: 400 }
      );
    }

    const sourceName = body.sourceName?.trim() || "Redacción ChatGPT / Manual";
    const firstLine = rawText.split(/\r?\n/)[0].slice(0, 120);
    const brands = (await getBrands(true)).map((b) => b.name);

    const rewritten = await rewriteNewsItem(
      {
        title: firstLine,
        snippet: rawText.slice(0, 2000),
        url: body.referenceUrl?.trim() || `https://chismes.local/manual/${Date.now()}`,
        sourceName,
        publishedAt: new Date().toISOString(),
        sourceType: "rss",
        language: "es",
      },
      brands
    );

    const chosenCategory: BeautyCategory =
      body.categoryHint &&
      (BEAUTY_CATEGORIES as readonly string[]).includes(body.categoryHint)
        ? (body.categoryHint as BeautyCategory)
        : rewritten.category || "Maquillaje";

    const finalTitle = rewritten.relevant && rewritten.title ? rewritten.title : firstLine;
    const finalSubtitle =
      rewritten.relevant && rewritten.subtitle
        ? rewritten.subtitle
        : `Reporte editorial basado en información de ${sourceName}.`;
    const finalContent =
      rewritten.relevant && rewritten.content ? rewritten.content : rawText;

    const baseSlug = slugify(finalTitle) || `noticia-${Date.now()}`;
    const originalUrl =
      body.referenceUrl?.trim() ||
      `https://chismes.local/manual/${Date.now()}-${baseSlug}`;

    let resolvedImage = body.imageUrl?.trim() || null;
    if (!resolvedImage && body.referenceUrl?.trim().startsWith("http")) {
      resolvedImage = await fetchOgImage(body.referenceUrl.trim());
    }

    const inserted = await insertArticle({
      slug: baseSlug,
      title: finalTitle,
      subtitle: finalSubtitle,
      content: finalContent,
      category: chosenCategory,
      tags:
        rewritten.tags && rewritten.tags.length > 0
          ? rewritten.tags
          : [chosenCategory],
      source_name: sourceName,
      original_url: originalUrl,
      image_url: resolvedImage,
      is_simulated: rewritten.isSimulated,
      published_at: new Date().toISOString(),
    });

    if (!inserted) {
      return NextResponse.json(
        { ok: false, error: "Ya existe una noticia con esa misma URL de referencia." },
        { status: 409 }
      );
    }

    return NextResponse.json({ ok: true, article: inserted }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Error al publicar";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
