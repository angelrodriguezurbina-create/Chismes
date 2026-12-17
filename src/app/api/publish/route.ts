import { NextRequest, NextResponse } from "next/server";
import { insertArticle, slugify } from "@/lib/db";
import { BEAUTY_CATEGORIES, BeautyCategory } from "@/lib/types";

export const dynamic = "force-dynamic";

function sanitizeCategory(raw?: string): BeautyCategory {
  if (!raw) return "Maquillaje";
  const found = BEAUTY_CATEGORIES.find(
    (c) => c.toLowerCase() === raw.trim().toLowerCase()
  );
  return found ?? "Maquillaje";
}

export async function POST(request: NextRequest) {
  const configuredSecret =
    process.env.PUBLISH_API_KEY?.trim() || process.env.CRON_SECRET?.trim();

  if (configuredSecret) {
    const auth = request.headers.get("authorization") || "";
    if (auth !== `Bearer ${configuredSecret}`) {
      return NextResponse.json(
        { ok: false, error: "No autorizado. Verifica tu Bearer token." },
        { status: 401 }
      );
    }
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      subtitle?: string;
      content?: string;
      category?: string;
      tags?: string[];
      source_name?: string;
      original_url?: string;
      image_url?: string;
    };

    const title = body.title?.trim();
    const content = body.content?.trim();

    if (!title || !content) {
      return NextResponse.json(
        { ok: false, error: "Los campos 'title' y 'content' son obligatorios." },
        { status: 400 }
      );
    }

    const category = sanitizeCategory(body.category);
    const subtitle =
      body.subtitle?.trim() ||
      content.split("\n")[0].slice(0, 180);
    const tags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 6)
      : [category];

    const baseSlug = slugify(title) || `noticia-${Date.now()}`;
    const originalUrl =
      body.original_url?.trim() ||
      `https://chismes.local/custom-gpt/${Date.now()}-${baseSlug}`;

    const inserted = await insertArticle({
      slug: baseSlug,
      title,
      subtitle,
      content,
      category,
      tags,
      source_name: body.source_name?.trim() || "Redacción Custom GPT",
      original_url: originalUrl,
      image_url: body.image_url?.trim() || null,
      is_simulated: false,
      published_at: new Date().toISOString(),
    });

    if (!inserted) {
      return NextResponse.json(
        { ok: false, error: "Ya existe una noticia con esa misma original_url." },
        { status: 409 }
      );
    }

    const origin = new URL(request.url).origin;
    return NextResponse.json(
      {
        ok: true,
        article: {
          id: inserted.id,
          slug: inserted.slug,
          title: inserted.title,
          category: inserted.category,
          published_at: inserted.published_at,
          url: `${origin}/article/${inserted.slug}`,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "JSON inválido";
    return NextResponse.json({ ok: false, error: msg }, { status: 400 });
  }
}
