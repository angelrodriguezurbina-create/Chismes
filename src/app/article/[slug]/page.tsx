import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleImage } from "@/components/ArticleImage";
import { NewspaperHeader } from "@/components/NewspaperHeader";
import {
  getCategoryY2kStyle,
  LipKissSticker,
  SparkleStar,
  StarburstBadge,
} from "@/components/Y2kStickers";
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

  const related = (
    await getArticles({ category: article.category, limit: 4 })
  ).filter((a) => a.id !== article.id);

  const formattedDate = new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(article.published_at));

  const paragraphs = article.content.split("\n\n").filter(Boolean);
  const style = getCategoryY2kStyle(article.category);

  return (
    <div className="min-h-screen flex flex-col">
      <NewspaperHeader activeCategory={article.category} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 rounded-full border-2 border-[#2A081C] bg-white px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2A081C] shadow-[3px_3px_0px_#FF1E8A] transition hover:-translate-y-0.5 hover:bg-[#FEF08A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a la revista
        </Link>

        <article className="relative overflow-hidden rounded-[36px] border-[3px] border-[#2A081C] bg-white p-5 shadow-[10px_10px_0px_#FF1E8A] sm:p-9">
          {/* Giant Magazine Poster Photo First! */}
          <figure className="relative mb-7 overflow-hidden rounded-[26px] border-[2.5px] border-[#2A081C] bg-[#FFE4F3]">
            <div className="aspect-[16/9] w-full overflow-hidden">
              <ArticleImage
                src={article.image_url}
                alt={article.title}
                category={article.category}
                seed={article.id}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border-2 border-[#2A081C] px-4 py-1 text-xs font-extrabold uppercase tracking-wider shadow-[3px_3px_0px_#2A081C] ${style.badgeBg} ${style.badgeText}`}
              >
                ★ {article.category}
              </span>
            </div>

            <div className="pointer-events-none absolute right-3 top-3">
              <StarburstBadge
                text={style.stickerWord}
                bg="#FACC15"
                className="h-18 w-18 sm:h-20 sm:w-20"
              />
            </div>

            <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#2A081C] bg-[#FFF0F8] px-4 py-2 text-xs font-bold text-[#6E3556]">
              <span>★ Foto Editorial · Fuente: {article.source_name}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#FF1E8A]" />
                {formattedDate}
              </span>
            </figcaption>
          </figure>

          {/* Glam Magazine Title */}
          <h1 className="font-serif text-3xl font-black italic leading-tight text-[#2A081C] sm:text-5xl">
            {article.title}
          </h1>

          {/* Glossy Pull-Quote Subtitle */}
          <div className="relative mt-5 rounded-2xl border-2 border-[#2A081C] bg-gradient-to-r from-[#FFE4F3] via-[#FFF8FC] to-[#E0F2FE] p-4 shadow-[4px_4px_0px_#22D3EE]">
            <p className="text-base font-bold leading-relaxed text-[#4A1033] sm:text-lg">
              {article.subtitle}
            </p>
            <div className="pointer-events-none absolute -bottom-4 right-4 hidden sm:block">
              <LipKissSticker className="h-10 w-14 rotate-6" />
            </div>
          </div>

          {/* Magazine Editorial Body with Pop Drop-Cap */}
          <div className="mt-7 space-y-5 text-base leading-relaxed text-[#2A081C]/90 sm:text-[17px]">
            {paragraphs.map((p, idx) => (
              <p
                key={idx}
                className={
                  idx === 0
                    ? "first-letter:float-left first-letter:mr-3 first-letter:font-serif first-letter:text-5xl first-letter:font-black first-letter:leading-none first-letter:text-[#FF1E8A]"
                    : ""
                }
              >
                {p}
              </p>
            ))}
          </div>

          {/* Bottom Charm Tags + Source Link */}
          <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-[#FF85C8] pt-6">
            <div className="flex flex-wrap gap-2">
              {article.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/?tag=${encodeURIComponent(tag)}`}
                  className="inline-flex items-center gap-1 rounded-full border-2 border-[#2A081C] bg-[#FEF08A] px-3.5 py-1 text-xs font-extrabold text-[#2A081C] shadow-[2px_2px_0px_#2A081C] transition hover:-translate-y-0.5 hover:bg-[#FF1E8A] hover:text-white"
                >
                  <Tag className="h-3 w-3" />
                  #{tag}
                </Link>
              ))}
            </div>

            <a
              href={article.original_url}
              target="_blank"
              rel="noopener noreferrer"
              className="y2k-glossy-pill inline-flex items-center gap-1.5 rounded-full border-2 border-[#2A081C] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white transition hover:-translate-y-0.5"
            >
              Ver fuente: {article.source_name}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </article>

        {/* Image-First Related Polaroids */}
        {related.length > 0 && (
          <section className="mt-12">
            <div className="mb-5 flex items-center gap-2">
              <SparkleStar className="h-6 w-6" color="#FF1E8A" />
              <h2 className="font-display text-2xl font-extrabold uppercase text-[#2A081C]">
                Más Tea de {article.category}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              {related.slice(0, 3).map((rel, i) => (
                <Link
                  key={rel.id}
                  href={`/article/${rel.slug}`}
                  className={`group overflow-hidden rounded-[28px] border-[2.5px] border-[#2A081C] bg-white p-2.5 shadow-[6px_6px_0px_#C084FC] transition duration-300 hover:-translate-y-1 ${
                    i % 2 === 0 ? "hover:-rotate-1" : "hover:rotate-1"
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-[20px] border-2 border-[#2A081C] bg-[#FFE4F3]">
                    <ArticleImage
                      src={rel.image_url}
                      alt={rel.title}
                      category={rel.category}
                      seed={rel.id}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                    />
                  </div>
                  <div className="px-2 pt-3 pb-1">
                    <h3 className="line-clamp-2 font-serif text-base font-black leading-snug text-[#2A081C] group-hover:text-[#FF1E8A]">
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
