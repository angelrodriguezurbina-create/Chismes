import { NextRequest, NextResponse } from "next/server";
import { addSource, deleteSource, getSources, toggleSource } from "@/lib/db";
import { SourceType } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ sources: await getSources(false) });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      type?: SourceType;
      url_or_query?: string;
      language?: "es" | "en";
    };

    if (!body.name?.trim() || !body.url_or_query?.trim()) {
      return NextResponse.json(
        { error: "Nombre y URL o término de búsqueda son obligatorios." },
        { status: 400 }
      );
    }

    const type: SourceType =
      body.type === "google_news" || body.type === "reddit" || body.type === "rss"
        ? body.type
        : "rss";
    const language = body.language === "en" ? "en" : "es";

    const created = await addSource({
      name: body.name,
      type,
      url_or_query: body.url_or_query,
      language,
    });

    return NextResponse.json({ source: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "No se pudo agregar la fuente";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as { id?: number; enabled?: boolean };
    if (typeof body.id !== "number" || typeof body.enabled !== "boolean") {
      return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
    }
    await toggleSource(body.id, body.enabled);
    return NextResponse.json({ ok: true, sources: await getSources(false) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Error actualizando fuente";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id || Number.isNaN(id)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }
  await deleteSource(id);
  return NextResponse.json({ ok: true, sources: await getSources(false) });
}
