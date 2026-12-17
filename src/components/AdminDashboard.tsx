"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BEAUTY_CATEGORIES,
  MonitoredBrand,
  NewsSource,
  SourceType,
  SyncLog,
} from "@/lib/types";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  RefreshCw,
  Rss,
  Sparkles,
  Tag,
  Trash2,
  AlertCircle,
} from "@/components/Icons";

interface AdminDashboardProps {
  initialMode: "ai-gemini" | "ai-openai" | "simulation";
  dbMode: "supabase" | "sqlite";
  initialSources: NewsSource[];
  initialBrands: MonitoredBrand[];
  initialLogs: SyncLog[];
  totalArticles: number;
}

export function AdminDashboard({
  initialMode,
  dbMode,
  initialSources,
  initialBrands,
  initialLogs,
  totalArticles,
}: AdminDashboardProps) {
  const [mode, setMode] = useState(initialMode);
  const [sources, setSources] = useState<NewsSource[]>(initialSources);
  const [brands, setBrands] = useState<MonitoredBrand[]>(initialBrands);
  const [logs, setLogs] = useState<SyncLog[]>(initialLogs);
  const [articleCount, setArticleCount] = useState(totalArticles);

  const [syncing, setSyncing] = useState(false);
  const [syncBanner, setSyncBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [expandedLogId, setExpandedLogId] = useState<number | null>(
    initialLogs[0]?.id ?? null
  );

  // Add source form
  const [newSourceName, setNewSourceName] = useState("");
  const [newSourceType, setNewSourceType] = useState<SourceType>("rss");
  const [newSourceQuery, setNewSourceQuery] = useState("");
  const [newSourceLang, setNewSourceLang] = useState<"es" | "en">("es");

  // Add brand form
  const [newBrandName, setNewBrandName] = useState("");
  const [newBrandRegion, setNewBrandRegion] = useState<"LATAM" | "Global">("LATAM");

  // Quick publish from ChatGPT / Instagram
  const [quickText, setQuickText] = useState("");
  const [quickSource, setQuickSource] = useState("ChatGPT / Novedades de maquillaje");
  const [quickUrl, setQuickUrl] = useState("");
  const [quickImage, setQuickImage] = useState("");
  const [quickCategory, setQuickCategory] = useState("");
  const [publishingQuick, setPublishingQuick] = useState(false);

  async function handleQuickPublish(e: React.FormEvent) {
    e.preventDefault();
    if (!quickText.trim()) return;
    setPublishingQuick(true);
    setSyncBanner(null);
    try {
      const res = await fetch("/api/quick-publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: quickText,
          sourceName: quickSource,
          referenceUrl: quickUrl,
          imageUrl: quickImage,
          categoryHint: quickCategory || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "No se pudo publicar la noticia");
      }
      setArticleCount((prev) => prev + 1);
      setQuickText("");
      setQuickUrl("");
      setQuickImage("");
      setSyncBanner({
        type: "success",
        text: `Noticia publicada con Gemini AI: "${data.article.title}" (${data.article.category}).`,
      });
    } catch (err) {
      setSyncBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Error al publicar",
      });
    } finally {
      setPublishingQuick(false);
    }
  }

  async function handleManualSync() {
    setSyncing(true);
    setSyncBanner(null);
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Error al sincronizar");
      }
      setMode(data.mode);
      setLogs(data.logs);
      if (data.logs?.[0]?.id) {
        setExpandedLogId(data.logs[0].id);
      }
      const r = data.result;
      setArticleCount((prev) => prev + (r.itemsPublished || 0));
      setSyncBanner({
        type: "success",
        text: `Sincronización completada (${data.mode}): ${r.itemsFound} encontradas, ${r.itemsPublished} publicadas, ${r.itemsSkippedDuplicate} duplicadas, ${r.itemsSkippedIrrelevant} descartadas.`,
      });
    } catch (err) {
      setSyncBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Error inesperado",
      });
    } finally {
      setSyncing(false);
    }
  }

  async function handleToggleSource(id: number, enabled: boolean) {
    const res = await fetch("/api/sources", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, enabled }),
    });
    if (res.ok) {
      const data = await res.json();
      setSources(data.sources);
    }
  }

  async function handleDeleteSource(id: number) {
    const res = await fetch(`/api/sources?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      const data = await res.json();
      setSources(data.sources);
    }
  }

  async function handleAddSource(e: React.FormEvent) {
    e.preventDefault();
    if (!newSourceName.trim() || !newSourceQuery.trim()) return;
    const res = await fetch("/api/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newSourceName,
        type: newSourceType,
        url_or_query: newSourceQuery,
        language: newSourceLang,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setSources((prev) => [...prev, data.source]);
      setNewSourceName("");
      setNewSourceQuery("");
    }
  }

  async function handleToggleBrand(id: number, enabled: boolean) {
    const res = await fetch("/api/brands", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, enabled }),
    });
    if (res.ok) {
      const data = await res.json();
      setBrands(data.brands);
    }
  }

  async function handleAddBrand(e: React.FormEvent) {
    e.preventDefault();
    if (!newBrandName.trim()) return;
    const res = await fetch("/api/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newBrandName,
        region: newBrandRegion,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setBrands((prev) => [...prev, data.brand]);
      setNewBrandName("");
    }
  }

  const enabledSourcesCount = sources.filter((s) => s.enabled).length;
  const enabledBrandsCount = brands.filter((b) => b.enabled).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Top Bar */}
      <div className="mb-8 flex flex-col justify-between gap-4 rounded-[30px] border-[3px] border-[#2A081C] bg-white/95 p-6 shadow-[8px_8px_0px_#FF1E8A] sm:flex-row sm:items-center">
        <div>
          <Link
            href="/"
            className="mb-2 inline-flex items-center gap-1.5 rounded-full border-2 border-[#2A081C] bg-[#FEF08A] px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-[#2A081C] hover:bg-[#67E8F9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a la Revista
          </Link>
          <h1 className="font-serif text-3xl font-black italic text-[#2A081C]">
            ★ VIP Backstage · Automatización & Glam
          </h1>
          <p className="mt-1 text-sm font-medium text-[#6E3556]">
            Controla fuentes RSS, subreddits, marcas monitoreadas y lanza sincronizaciones con IA.
          </p>
        </div>

        <button
          onClick={handleManualSync}
          disabled={syncing}
          className="y2k-glossy-pill inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#2A081C] px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Buscando chismes..." : "★ Sincronizar Noticias Ahora"}
        </button>
      </div>

      {syncBanner && (
        <div
          className={`mb-6 flex items-start gap-2.5 rounded-sm border p-4 text-sm ${
            syncBanner.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          {syncBanner.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{syncBanner.text}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[24px] border-2 border-[#2A081C] bg-white p-4 shadow-[5px_5px_0px_#FF1E8A]">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-[#B80D68]">
            <span>Motor de IA</span>
            <Sparkles className="h-4 w-4 text-[#FF1E8A]" />
          </div>
          <p className="mt-2 font-serif text-xl font-black text-[#2A081C]">
            {mode === "ai-gemini"
              ? "Gemini API ★"
              : mode === "ai-openai"
                ? "OpenAI API ★"
                : "Modo Simulación"}
          </p>
          <p className="mt-1 text-xs font-medium text-[#6E3556]">
            {mode === "simulation"
              ? "Configura GEMINI_API_KEY en .env.local para IA real"
              : "Redacción periodística con IA activa"}
          </p>
        </div>

        <div className="rounded-[24px] border-2 border-[#2A081C] bg-white p-4 shadow-[5px_5px_0px_#22D3EE]">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#0E7490]">
            Cron Automático
          </div>
          <p className="mt-2 font-serif text-xl font-black text-[#2A081C]">
            Cada 6 horas
          </p>
          <p className="mt-1 text-xs font-medium text-[#6E3556]">
            Ruta: <code>/api/cron/sync</code>
          </p>
        </div>

        <div className="rounded-[24px] border-2 border-[#2A081C] bg-white p-4 shadow-[5px_5px_0px_#C084FC]">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#7E22CE]">
            Fuentes Activas
          </div>
          <p className="mt-2 font-serif text-xl font-black text-[#2A081C]">
            {enabledSourcesCount} / {sources.length}
          </p>
          <p className="mt-1 text-xs font-medium text-[#6E3556]">
            Google News, Reddit y portales RSS
          </p>
        </div>

        <div className="rounded-[24px] border-2 border-[#2A081C] bg-white p-4 shadow-[5px_5px_0px_#FACC15]">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#A16207]">
            Noticias y Base de Datos
          </div>
          <p className="mt-2 font-serif text-xl font-black text-[#2A081C]">
            {articleCount} · {dbMode === "supabase" ? "Supabase" : "SQLite Local"}
          </p>
          <p className="mt-1 text-xs font-medium text-[#6E3556]">
            {enabledBrandsCount} marcas monitoreadas
          </p>
        </div>
      </div>

      {/* Quick Publish from ChatGPT / Instagram */}
      <section className="mb-10 rounded-[28px] border-[2.5px] border-[#2A081C] bg-white p-6 shadow-[7px_7px_0px_#FF1E8A]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#FF1E8A]" />
            <h2 className="font-serif text-xl font-black italic text-[#2A081C]">
              ★ Publicar desde ChatGPT / Instagram (1 Clic con IA)
            </h2>
          </div>
          <span className="text-xs font-semibold text-[#6E3556]">
            Pega el texto de tu chat o post y Gemini lo formatea y publica en portada
          </span>
        </div>

        <form onSubmit={handleQuickPublish} className="space-y-3">
          <textarea
            rows={4}
            placeholder="Pega aquí la noticia, chisme o respuesta de tu chat de ChatGPT (o el caption de Instagram)..."
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            className="w-full rounded-sm border border-[#D4CEC3] p-3 text-sm text-[#141414] focus:border-[#8B1E3F] focus:outline-none"
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <input
              type="text"
              placeholder="Fuente (ej: ChatGPT / @ateneaprofesional)"
              value={quickSource}
              onChange={(e) => setQuickSource(e.target.value)}
              className="rounded-sm border border-[#D4CEC3] px-3 py-2 text-xs sm:col-span-3"
            />
            <select
              value={quickCategory}
              onChange={(e) => setQuickCategory(e.target.value)}
              className="rounded-sm border border-[#D4CEC3] px-2.5 py-2 text-xs sm:col-span-2"
            >
              <option value="">Categoría automática (IA)</option>
              {BEAUTY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="url"
              placeholder="URL de referencia (opcional)"
              value={quickUrl}
              onChange={(e) => setQuickUrl(e.target.value)}
              className="rounded-sm border border-[#D4CEC3] px-3 py-2 text-xs sm:col-span-3"
            />
            <input
              type="url"
              placeholder="URL de imagen (opcional)"
              value={quickImage}
              onChange={(e) => setQuickImage(e.target.value)}
              className="rounded-sm border border-[#D4CEC3] px-3 py-2 text-xs sm:col-span-2"
            />
            <button
              type="submit"
              disabled={publishingQuick || !quickText.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-[#141414] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#8B1E3F] disabled:opacity-50 sm:col-span-2"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {publishingQuick ? "Publicando..." : "Publicar Ahora"}
            </button>
          </div>
        </form>
      </section>

      {/* Sources & Brands Grid */}
      <div className="mb-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sources */}
        <section className="rounded-[28px] border-[2.5px] border-[#2A081C] bg-white p-6 shadow-[7px_7px_0px_#22D3EE] lg:col-span-7">
          <div className="mb-4 flex items-center gap-2">
            <Rss className="h-5 w-5 text-[#FF1E8A]" />
            <h2 className="font-serif text-xl font-black italic text-[#2A081C]">
              Fuentes de Noticias (RSS / Google News / Reddit)
            </h2>
          </div>

          <div className="divide-y divide-[#F0ECE4]">
            {sources.map((src) => (
              <div
                key={src.id}
                className="flex items-center justify-between gap-3 py-3 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#141414] truncate">
                      {src.name}
                    </span>
                    <span className="rounded bg-[#F3EFE8] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#55504A]">
                      {src.type} · {src.language}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[#6A645C]">
                    {src.url_or_query}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleSource(src.id, !src.enabled)}
                    className={`rounded-sm px-2.5 py-1 text-xs font-semibold transition ${
                      src.enabled
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        : "bg-stone-200 text-stone-600 hover:bg-stone-300"
                    }`}
                  >
                    {src.enabled ? "Activa" : "Pausada"}
                  </button>
                  <button
                    onClick={() => handleDeleteSource(src.id)}
                    title="Eliminar fuente"
                    className="rounded-sm p-1 text-[#7A736A] hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddSource}
            className="mt-5 grid grid-cols-1 gap-2 border-t border-[#E5E0D8] pt-4 sm:grid-cols-12"
          >
            <input
              type="text"
              placeholder="Nombre (ej: Vogue Beauty)"
              value={newSourceName}
              onChange={(e) => setNewSourceName(e.target.value)}
              className="rounded-sm border border-[#D4CEC3] px-2.5 py-1.5 text-xs sm:col-span-4"
            />
            <select
              value={newSourceType}
              onChange={(e) => setNewSourceType(e.target.value as SourceType)}
              className="rounded-sm border border-[#D4CEC3] px-2 py-1.5 text-xs sm:col-span-2"
            >
              <option value="rss">RSS URL</option>
              <option value="google_news">Google News</option>
              <option value="reddit">Reddit</option>
            </select>
            <input
              type="text"
              placeholder="URL RSS, término o subreddit"
              value={newSourceQuery}
              onChange={(e) => setNewSourceQuery(e.target.value)}
              className="rounded-sm border border-[#D4CEC3] px-2.5 py-1.5 text-xs sm:col-span-4"
            />
            <select
              value={newSourceLang}
              onChange={(e) => setNewSourceLang(e.target.value as "es" | "en")}
              className="rounded-sm border border-[#D4CEC3] px-2 py-1.5 text-xs sm:col-span-1"
            >
              <option value="es">ES</option>
              <option value="en">EN</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-sm bg-[#141414] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#8B1E3F] sm:col-span-1"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>
        </section>

        {/* Brands */}
        <section className="rounded-[28px] border-[2.5px] border-[#2A081C] bg-white p-6 shadow-[7px_7px_0px_#C084FC] lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Tag className="h-5 w-5 text-[#FF1E8A]" />
            <h2 className="font-serif text-xl font-black italic text-[#2A081C]">
              Marcas Monitoreadas
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {brands.map((brand) => (
              <button
                key={brand.id}
                onClick={() => handleToggleBrand(brand.id, !brand.enabled)}
                className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-extrabold transition ${
                  brand.enabled
                    ? "border-[#2A081C] bg-[#FFE4F3] text-[#B80D68] shadow-[2px_2px_0px_#2A081C]"
                    : "border-[#D4CEC3] bg-[#FAF8F5] text-[#8B7A84] line-through"
                }`}
              >
                <span>{brand.name}</span>
                <span className="text-[10px] opacity-75">({brand.region})</span>
              </button>
            ))}
          </div>

          <form
            onSubmit={handleAddBrand}
            className="mt-6 flex flex-wrap gap-2 border-t border-[#E5E0D8] pt-4"
          >
            <input
              type="text"
              placeholder="Nueva marca (ej: Sol de Janeiro)"
              value={newBrandName}
              onChange={(e) => setNewBrandName(e.target.value)}
              className="flex-1 rounded-sm border border-[#D4CEC3] px-2.5 py-1.5 text-xs"
            />
            <select
              value={newBrandRegion}
              onChange={(e) =>
                setNewBrandRegion(e.target.value as "LATAM" | "Global")
              }
              className="rounded-sm border border-[#D4CEC3] px-2 py-1.5 text-xs"
            >
              <option value="LATAM">LATAM</option>
              <option value="Global">Global</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-sm bg-[#141414] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#8B1E3F]"
            >
              <Plus className="h-3.5 w-3.5" /> Agregar
            </button>
          </form>
        </section>
      </div>

      {/* Sync Logs */}
      <section className="rounded-[28px] border-[2.5px] border-[#2A081C] bg-white p-6 shadow-[7px_7px_0px_#FACC15]">
        <h2 className="mb-4 font-serif text-xl font-black italic text-[#2A081C]">
          Registro de Sincronizaciones (Logs)
        </h2>

        {logs.length === 0 ? (
          <p className="text-sm text-[#6A645C]">
            Aún no se han ejecutado sincronizaciones. Haz clic en{" "}
            <strong>&ldquo;Sincronizar Noticias Ahora&rdquo;</strong> para probar el flujo completo.
          </p>
        ) : (
          <div className="divide-y divide-[#E5E0D8]">
            {logs.map((log) => {
              const isOpen = expandedLogId === log.id;
              return (
                <div key={log.id} className="py-3">
                  <button
                    onClick={() => setExpandedLogId(isOpen ? null : log.id)}
                    className="flex w-full flex-wrap items-center justify-between gap-2 text-left text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-sm px-2 py-0.5 text-[11px] font-semibold uppercase ${
                          log.status === "success"
                            ? "bg-emerald-100 text-emerald-800"
                            : log.status === "partial"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-red-100 text-red-800"
                        }`}
                      >
                        {log.status}
                      </span>
                      <span className="font-semibold text-[#141414]">
                        {new Date(log.started_at).toLocaleString("es-CO")}
                      </span>
                      <span className="rounded bg-[#F3EFE8] px-1.5 py-0.5 text-xs text-[#55504A]">
                        {log.trigger_type} · {log.mode}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-[#55504A]">
                      <span>Encontradas: {log.items_found}</span>
                      <span className="font-semibold text-emerald-700">
                        Publicadas: {log.items_published}
                      </span>
                      <span>Duplicadas: {log.items_skipped_duplicate}</span>
                      <span>Descartadas: {log.items_skipped_irrelevant}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="mt-3 rounded-sm bg-[#FAF8F5] p-3 text-xs">
                      {log.error_message && (
                        <p className="mb-2 text-red-700">
                          <strong>Avisos:</strong> {log.error_message}
                        </p>
                      )}
                      {log.details.length === 0 ? (
                        <p className="text-[#6A645C]">Sin elementos procesados en esta ejecución.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {log.details.map((d, i) => (
                            <li
                              key={i}
                              className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE1] pb-1 last:border-none"
                            >
                              <div className="min-w-0 flex-1">
                                <span
                                  className={`mr-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                    d.outcome === "published"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : d.outcome === "duplicate"
                                        ? "bg-stone-200 text-stone-700"
                                        : d.outcome === "irrelevant"
                                          ? "bg-amber-100 text-amber-800"
                                          : "bg-red-100 text-red-800"
                                  }`}
                                >
                                  {d.outcome}
                                </span>
                                <span className="font-medium text-[#141414]">
                                  {d.title}
                                </span>
                                {d.reason && (
                                  <span className="ml-2 text-[#6A645C]">
                                    — {d.reason}
                                  </span>
                                )}
                              </div>
                              <span className="text-[#6A645C]">{d.source}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
