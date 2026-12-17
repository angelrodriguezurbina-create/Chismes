import { AdminDashboard } from "@/components/AdminDashboard";
import { getActiveAiMode } from "@/lib/ai-rewriter";
import { getArticles, getBrands, getDatabaseMode, getSources, getSyncLogs } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const mode = getActiveAiMode();
  const dbMode = getDatabaseMode();
  const [sources, brands, logs, articles] = await Promise.all([
    getSources(false),
    getBrands(false),
    getSyncLogs(25),
    getArticles({ limit: 500 }),
  ]);

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <AdminDashboard
        initialMode={mode}
        dbMode={dbMode}
        initialSources={sources}
        initialBrands={brands}
        initialLogs={logs}
        totalArticles={articles.length}
      />
    </div>
  );
}
