import { NextResponse } from "next/server";
import { getActiveAiMode } from "@/lib/ai-rewriter";
import { getSyncLogs } from "@/lib/db";
import { runNewsSync } from "@/lib/sync";

export const dynamic = "force-dynamic";

export async function GET() {
  const logs = await getSyncLogs(25);
  return NextResponse.json({
    mode: getActiveAiMode(),
    logs,
  });
}

export async function POST() {
  try {
    const result = await runNewsSync("manual");
    const logs = await getSyncLogs(25);
    return NextResponse.json({
      ok: true,
      result,
      mode: getActiveAiMode(),
      logs,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error desconocido";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500 }
    );
  }
}
