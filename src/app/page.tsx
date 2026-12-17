import Link from "next/link";
import { ArticleImage } from "@/components/ArticleImage";
import { NewspaperHeader } from "@/components/NewspaperHeader";
import { getActiveAiMode } from "@/lib/ai-rewriter";
import { getArticles, getSyncLogs } from "@/lib/db";
import { Clock, ExternalLink, Sparkles, Tag } from "@/components/Icons";

export const dynamic = "force-dynamic";

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Reciente";
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tag?: string; q?: string }>;
}) {
  const params = await searchParams;
  const activeCategory = params.category || "Todas";
  const activeTag = params.tag || "";
  const searchQuery = params.q || "";

  const articles = await getArticles({
    category: activeCategory,
    tag: activeTag || undefined,
    search: searchQuery || undefined,
    limit: 36,
  });

  const aiMode = getActiveAiMode();
  let latestLog = undefined;
  try {
    latestLog = (await getSyncLogs(1))[0];
  } catch {
    latestLog = undefined;
  }
  const leadArticle = articles[0] ?? null;
  const secondaryArticles = articles.slice(1, 4);
  const gridArticles = articles.slice(4);

  return (
    <div className="min-h-screen flex flex-col">
      <NewspaperHeader activeCategory={activeCategory} searchQuery={searchQuery} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        {/* Status / Simulation Ribbon */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#E5E0D8] bg-white px-4 py-2.5 text-xs text-[#55504A]">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-[#8B1E3F]" />
            <span>
              Motor editorial:{" "}
              <strong className="text-[#141414]">
                {aiMode === "ai-gemini"
                  ? "Gemini AI Activo"
                  : aiMode === "ai-openai"
                    ? "OpenAI Activo"
                    : "Modo Simulación (sin API key)"}
              </strong>
            </span>
            {activeTag && (
              <span className="ml-2 inline-flex items-center gap-1 rounded bg-[#F3EFE8] px-2 py-0.5 text-[#141414]">
                Etiqueta: <strong>{activeTag}</strong>
                <Link href="/" className="ml-1 text-[#8B1E3F] hover:underline">
                  ×
                </Link>
              </span>
            )}
          </div>
          <div>
            {latestLog ? (
              <span>
                Última sincronización:{" "}
                <strong className="text-[#141414]">
                  {formatRelativeDate(latestLog.started_at)}
                </strong>{" "}
                ({latestLog.items_published} publicadas)
              </span>
            ) : (
              <span>
                Edición inicial lista ·{" "}
                <Link href="/admin" className="font-semibold text-[#8B1E3F] hover:underline">
                  Sincronizar fuentes ahora
                </Link>
              </span>
            )}
          </div>
        </div>

        {articles.length === 0 ? (
          <div className="rounded-sm border border-[#E5E0D8] bg-white p-12 text-center">
            <h2 className="font-serif text-2xl font-bold text-[#141414]">
              No hay noticias para este filtro
            </h2>
            <p className="mt-2 text-sm text-[#6A645C]">
              Prueba limpiando la búsqueda o sincroniza nuevas fuentes desde el panel de redacción.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                href="/"
                className="rounded-sm border border-[#141414] px-4 py-2 text-sm font-medium hover:bg-[#141414] hover:text-white"
              >
                Ver todas las noticias
              </Link>
              <Link
                href="/admin"
                className="rounded-sm bg-[#8B1E3F] px-4 py-2 text-sm font-medium text-white hover:bg-[#701631]"
              >
                Ir a /admin
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Front Page Hero: Lead + 3 Secondary */}
            {leadArticle && (
              <section className="grid grid-cols-1 gap-8 border-b-2 border-[#141414] pb-8 lg:grid-cols-12">
                <article className="lg:col-span-7 lg:border-r lg:border-[#E5E0D8] lg:pr-8">
                  <Link
                    href={`/article/${leadArticle.slug}`}
                    className="group mb-4 block aspect-[16/9] w-full overflow-hidden rounded-sm bg-[#EFEAE1]"
                  >
                    <ArticleImage
                      src={leadArticle.image_url}
                      alt={leadArticle.title}
                      category={leadArticle.category}
                      seed={leadArticle.id}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </Link>

                  <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-sm bg-[#8B1E3F] px-2 py-0.5 font-semibold uppercase tracking-wider text-white">
                      {leadArticle.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#6A645C]">
                      <Clock className="h-3 w-3" />
                      {formatRelativeDate(leadArticle.published_at)}
                    </span>
                    {leadArticle.is_simulated && (
                      <span className="rounded-sm border border-[#D4CEC3] bg-[#F3EFE8] px-1.5 py-0.5 text-[11px] text-[#55504A]">
                        Simulación
                      </span>
                    )}
                  </div>

                  <Link href={`/article/${leadArticle.slug}`} className="group block">
                    <h2 className="font-serif text-3xl font-bold leading-tight text-[#141414] transition group-hover:text-[#8B1E3F] sm:text-4xl">
                      {leadArticle.title}
                    </h2>
                  </Link>

                  <p className="mt-3 text-base leading-relaxed text-[#433E38] sm:text-lg">
                    {leadArticle.subtitle}
                  </p>

                  <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-[#55504A]">
                    {leadArticle.content.split("\n\n")[0]}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex flex-wrap gap-1.5">
                      {leadArticle.tags.map((tag) => (
                        <Link
                          key={tag}
                          href={`/?tag=${encodeURIComponent(tag)}`}
                          className="inline-flex items-center gap-1 rounded-sm border border-[#E5E0D8] bg-[#FAF8F5] px-2 py-0.5 text-xs font-medium text-[#3D3934] hover:border-[#8B1E3F] hover:text-[#8B1E3F]"
                        >
                          <Tag className="h-2.5 w-2.5" />
                          {tag}
                        </Link>
                      ))}
                    </div>
                    <span className="text-xs text-[#6A645C]">
                      Fuente: <strong>{leadArticle.source_name}</strong>
                    </span>
                  </div>
                </article>

                {/* Secondary Column */}
                <div className="flex flex-col divide-y divide-[#E5E0D8] lg:col-span-5">
                  {secondaryArticles.map((art) => (
                    <article key={art.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                      <div className="min-w-0 flex-1">
                        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold uppercase tracking-wider text-[#8B1E3F]">
                            {art.category}
                          </span>
                          <span className="text-[#6A645C]">
                            {formatRelativeDate(art.published_at)}
                          </span>
                        </div>
                        <Link href={`/article/${art.slug}`} className="group block">
                          <h3 className="font-serif text-lg font-bold leading-snug text-[#141414] group-hover:text-[#8B1E3F] sm:text-xl">
                            {art.title}
                          </h3>
                        </Link>
                        <p className="mt-1.5 line-clamp-2 text-sm text-[#55504A]">
                          {art.subtitle}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {art.tags.slice(0, 3).map((t) => (
                            <Link
                              key={t}
                              href={`/?tag=${encodeURIComponent(t)}`}
                              className="rounded-sm bg-[#F3EFE8] px-1.5 py-0.5 text-[11px] font-medium text-[#3D3934] hover:text-[#8B1E3F]"
                            >
                              #{t}
                            </Link>
                          ))}
                        </div>
                      </div>
                      <Link
                        href={`/article/${art.slug}`}
                        className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-sm bg-[#EFEAE1] sm:h-28 sm:w-28"
                      >
                        <ArticleImage
                          src={art.image_url}
                          alt={art.title}
                          category={art.category}
                          seed={art.id}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      </Link>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* Remaining Articles Grid */}
            {gridArticles.length > 0 && (
              <section className="mt-8">
                <h2 className="mb-5 font-serif text-2xl font-bold text-[#141414]">
                  Más Noticias de Belleza
                </h2>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {gridArticles.map((art) => (
                    <article
                      key={art.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-sm border border-[#E5E0D8] bg-white transition hover:border-[#C5BEB2]"
                    >
                      <div>
                        <Link
                          href={`/article/${art.slug}`}
                          className="block aspect-[16/10] w-full overflow-hidden bg-[#EFEAE1]"
                        >
                          <ArticleImage
                            src={art.image_url}
                            alt={art.title}
                            category={art.category}
                            seed={art.id}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        </Link>
                        <div className="p-5 pb-3">
                          <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold uppercase tracking-wider text-[#8B1E3F]">
                              {art.category}
                            </span>
                            <span className="text-[#6A645C]">
                              {formatRelativeDate(art.published_at)}
                            </span>
                          </div>
                          <Link href={`/article/${art.slug}`} className="block">
                            <h3 className="font-serif text-xl font-bold leading-snug text-[#141414] group-hover:text-[#8B1E3F]">
                              {art.title}
                            </h3>
                          </Link>
                          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#55504A]">
                            {art.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2 border-t border-[#F0ECE4] px-5 py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6A645C]">
                          <div className="flex flex-wrap gap-1">
                            {art.tags.slice(0, 3).map((t) => (
                              <Link
                                key={t}
                                href={`/?tag=${encodeURIComponent(t)}`}
                                className="rounded-sm bg-[#F3EFE8] px-1.5 py-0.5 text-[11px] font-medium text-[#3D3934] hover:text-[#8B1E3F]"
                              >
                                {t}
                              </Link>
                            ))}
                          </div>
                          <a
                            href={art.original_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:text-[#8B1E3F]"
                          >
                            Fuente <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-[#E5E0D8] bg-[#F3EFE8] py-6 text-center text-xs text-[#6A645C]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row">
          <span>
            © {new Date().getFullYear()} El Chisme Beauty · Redacción Automatizada con IA
          </span>
          <Link href="/admin" className="font-medium text-[#3D3934] hover:text-[#8B1E3F]">
            Panel de Redacción (/admin)
          </Link>
        </div>
      </footer>
    </div>
  );
}
