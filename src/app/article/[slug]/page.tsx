import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleImage } from "@/components/ArticleImage";
import { NewspaperHeader } from "@/components/NewspaperHeader";
import { getArticleBySlug, getArticles } from "@/lib/db";
import { ArrowLeft, Clock, ExternalLink, Tag } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const related = (await getArticles({ category: article.category, limit: 4 })).filter(
    (a) => a.id !== article.id
  );

  const formattedDate = new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(article.published_at));

  const paragraphs = article.content.split("\n\n").filter(Boolean);

  return (
    <div className="min-h-screen flex flex-col">
      <NewspaperHeader activeCategory={article.category} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#55504A] hover:text-[#8B1E3F]"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a la portada
        </Link>

        <article className="rounded-sm border border-[#E5E0D8] bg-white p-6 sm:p-10">
          <div className="mb-4 flex flex-wrap items-center gap-2.5 text-xs">
            <span className="rounded-sm bg-[#8B1E3F] px-2.5 py-1 font-semibold uppercase tracking-wider text-white">
              {article.category}
            </span>
            <span className="inline-flex items-center gap-1 text-[#6A645C] capitalize">
              <Clock className="h-3.5 w-3.5" />
              {formattedDate}
            </span>
            {article.is_simulated && (
              <span className="rounded-sm border border-[#D4CEC3] bg-[#F3EFE8] px-2 py-0.5 text-[#55504A]">
                Modo Simulación
              </span>
            )}
          </div>

          <h1 className="font-serif text-3xl font-bold leading-tight text-[#141414] sm:text-4xl">
            {article.title}
          </h1>

          <p className="mt-4 border-l-2 border-[#8B1E3F] pl-4 text-lg leading-relaxed text-[#433E38]">
            {article.subtitle}
          </p>

          <figure className="mt-6 overflow-hidden rounded-sm bg-[#EFEAE1]">
            <div className="aspect-[16/9] w-full overflow-hidden">
              <ArticleImage
                src={article.image_url}
                alt={article.title}
                category={article.category}
                seed={article.id}
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="border-t border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs text-[#6A645C]">
              Imagen de referencia · Fuente: {article.source_name}
            </figcaption>
          </figure>

          <div className="mt-6 space-y-5 text-base leading-relaxed text-[#262320]">
            {paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E0D8] pt-5">
            <div className="flex flex-wrap gap-2">
              {article.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/?tag=${encodeURIComponent(tag)}`}
                  className="inline-flex items-center gap-1 rounded-sm border border-[#E5E0D8] bg-[#FAF8F5] px-2.5 py-1 text-xs font-medium text-[#3D3934] hover:border-[#8B1E3F] hover:text-[#8B1E3F]"
                >
                  <Tag className="h-3 w-3" />
                  {tag}
                </Link>
              ))}
            </div>

            <a
              href={article.original_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#141414] px-3 py-1.5 text-xs font-semibold text-[#141414] transition hover:bg-[#141414] hover:text-white"
            >
              Fuente original: {article.source_name}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </article>

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 font-serif text-2xl font-bold text-[#141414]">
              En la misma sección
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {related.slice(0, 3).map((rel) => (
                <Link
                  key={rel.id}
                  href={`/article/${rel.slug}`}
                  className="group overflow-hidden rounded-sm border border-[#E5E0D8] bg-white transition hover:border-[#8B1E3F]"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#EFEAE1]">
                    <ArticleImage
                      src={rel.image_url}
                      alt={rel.title}
                      category={rel.category}
                      seed={rel.id}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B1E3F]">
                      {rel.category}
                    </span>
                    <h3 className="mt-1 font-serif text-lg font-bold leading-snug text-[#141414] group-hover:text-[#8B1E3F]">
                      {rel.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
