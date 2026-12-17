import { NextRequest, NextResponse } from "next/server";
import { getArticles } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") ?? undefined;
  const tag = searchParams.get("tag") ?? undefined;
  const search = searchParams.get("search") ?? undefined;
  const limit = Math.min(Number(searchParams.get("limit") ?? 30), 100);
  const offset = Math.max(Number(searchParams.get("offset") ?? 0), 0);

  const articles = await getArticles({ category, tag, search, limit, offset });
  return NextResponse.json({ articles });
}
