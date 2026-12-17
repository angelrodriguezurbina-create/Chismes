import { NextRequest, NextResponse } from "next/server";
import { addBrand, getBrands, toggleBrand } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ brands: await getBrands(false) });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      region?: "LATAM" | "Global";
    };

    if (!body.name?.trim()) {
      return NextResponse.json(
        { error: "El nombre de la marca es obligatorio." },
        { status: 400 }
      );
    }

    const region = body.region === "LATAM" ? "LATAM" : "Global";
    const created = await addBrand(body.name, region);
    return NextResponse.json({ brand: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "No se pudo agregar la marca";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as { id?: number; enabled?: boolean };
    if (typeof body.id !== "number" || typeof body.enabled !== "boolean") {
      return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
    }
    await toggleBrand(body.id, body.enabled);
    return NextResponse.json({ ok: true, brands: await getBrands(false) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Error actualizando marca";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
