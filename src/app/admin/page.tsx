import { AdminDashboard } from "@/components/AdminDashboard";
import { getActiveAiMode } from "@/lib/ai-rewriter";
import { getArticles, getBrands, getSources, getSyncLogs } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function AdminPage() {
  const mode = getActiveAiMode();
  const sources = getSources(false);
  const brands = getBrands(false);
  const logs = getSyncLogs(25);
  const totalArticles = getArticles({ limit: 500 }).length;

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <AdminDashboard
        initialMode={mode}
        initialSources={sources}
        initialBrands={brands}
        initialLogs={logs}
        totalArticles={totalArticles}
      />
    </div>
  );
}
