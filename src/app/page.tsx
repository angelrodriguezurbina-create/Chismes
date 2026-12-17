import Link from "next/link";
import { ArticleImage } from "@/components/ArticleImage";
import { NewspaperHeader } from "@/components/NewspaperHeader";
import {
  ButterflySticker,
  FlipPhoneSticker,
  getCategoryY2kStyle,
  HoloDiscSticker,
  LipKissSticker,
  SparkleStar,
  StarburstBadge,
} from "@/components/Y2kStickers";
import { getActiveAiMode } from "@/lib/ai-rewriter";
import { getArticles, getSyncLogs } from "@/lib/db";
import { Clock, ExternalLink, Sparkles } from "@/components/Icons";

export const dynamic = "force-dynamic";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Hoy";
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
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
        {/* Glossy Y2K Status Pill Bar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-full border-2 border-[#2A081C] bg-white/90 px-5 py-2 text-xs font-bold text-[#2A081C] shadow-[4px_4px_0px_#C084FC]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FF1E8A] px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-white">
              <Sparkles className="h-3 w-3 text-[#FACC15]" />
              {aiMode === "ai-gemini"
                ? "Glam Bot Gemini ★ Live"
                : aiMode === "ai-openai"
                  ? "Glam Bot OpenAI ★ Live"
                  : "Modo Preview Glam"}
            </span>

            {activeTag && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2A081C] bg-[#FEF08A] px-3 py-0.5 text-[#2A081C]">
                ★ #{activeTag}
                <Link
                  href="/"
                  className="ml-1 font-extrabold text-[#FF1E8A] hover:scale-110"
                >
                  ✕
                </Link>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-[#6E3556]">
            {latestLog ? (
              <span>
                Último drop: <strong className="text-[#2A081C]">{formatShortDate(latestLog.started_at)}</strong> · +{latestLog.items_published} looks & chismes
              </span>
            ) : (
              <Link href="/admin" className="font-extrabold text-[#FF1E8A] hover:underline">
                ★ Sincronizar chismes ahora →
              </Link>
            )}
          </div>
        </div>

        {articles.length === 0 ? (
          <div className="relative mx-auto max-w-xl rounded-[32px] border-[3px] border-[#2A081C] bg-white p-10 text-center shadow-[8px_8px_0px_#FF1E8A]">
            <div className="mx-auto mb-3 flex justify-center">
              <FlipPhoneSticker className="h-20 w-20" />
            </div>
            <h2 className="font-serif text-3xl font-black italic text-[#2A081C]">
              ¡Oops! No encontramos ese chisme todavía
            </h2>
            <p className="mt-2 text-sm font-medium text-[#6E3556]">
              Prueba otra marca o trae noticias frescas desde el Backstage VIP.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/"
                className="rounded-full border-2 border-[#2A081C] bg-[#67E8F9] px-5 py-2 text-sm font-extrabold text-[#2A081C] shadow-[3px_3px_0px_#2A081C] transition hover:-translate-y-0.5"
              >
                Ver toda la revista
              </Link>
              <Link
                href="/admin"
                className="y2k-glossy-pill rounded-full border-2 border-[#2A081C] px-5 py-2 text-sm font-extrabold text-white transition hover:-translate-y-0.5"
              >
                Ir a Backstage /admin
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* ================= HERO MAGAZINE SPREAD: COVER GIRL + 3 POLAROIDS ================= */}
            {leadArticle && (
              <section className="mb-14 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
                {/* Main Magazine Cover Card (75%+ Image!) */}
                <article className="group relative flex min-h-[430px] flex-col justify-end overflow-hidden rounded-[36px] border-[3px] border-[#2A081C] bg-[#2A081C] shadow-[10px_10px_0px_#FF1E8A] sm:min-h-[540px] lg:col-span-7">
                  <Link
                    href={`/article/${leadArticle.slug}`}
                    className="absolute inset-0 block"
                    aria-label={leadArticle.title}
                  >
                    <ArticleImage
                      src={leadArticle.image_url}
                      alt={leadArticle.title}
                      category={leadArticle.category}
                      seed={leadArticle.id}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                    {/* Glossy Y2K Magazine Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#2A081C] via-[#2A081C]/45 to-transparent" />
                  </Link>

                  {/* Top Magazine Cover Stickers */}
                  <div className="pointer-events-none absolute left-5 top-5 z-10 flex flex-wrap items-center gap-2">
                    <span className="rounded-full border-2 border-[#2A081C] bg-[#FF1E8A] px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-white shadow-[3px_3px_0px_#FACC15]">
                      ★ {leadArticle.category}
                    </span>
                    <span className="rounded-full border-2 border-[#2A081C] bg-white/95 px-3 py-1 text-[11px] font-extrabold text-[#2A081C]">
                      {formatShortDate(leadArticle.published_at)}
                    </span>
                  </div>

                  <div className="pointer-events-none absolute right-4 top-4 z-10">
                    <StarburstBadge
                      text="PORTADA VIP"
                      bg="#FACC15"
                      className="h-20 w-20 sm:h-24 sm:w-24"
                    />
                  </div>

                  {/* Bottom Magazine Cover Headline Overlay */}
                  <div className="relative z-10 p-6 sm:p-8">
                    <Link href={`/article/${leadArticle.slug}`} className="block">
                      <h2 className="font-serif text-2xl font-black italic leading-tight text-white drop-shadow-[0_3px_0_#2A081C] transition group-hover:text-[#FEF08A] sm:text-4xl">
                        {leadArticle.title}
                      </h2>
                    </Link>

                    <p className="mt-2 line-clamp-1 text-sm font-semibold text-[#FFE4F3]">
                      {leadArticle.subtitle}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {leadArticle.tags.slice(0, 4).map((tag) => (
                          <Link
                            key={tag}
                            href={`/?tag=${encodeURIComponent(tag)}`}
                            className="rounded-full border-2 border-[#2A081C] bg-[#67E8F9] px-3 py-0.5 text-xs font-extrabold text-[#2A081C] shadow-[2px_2px_0px_#2A081C] transition hover:-translate-y-0.5 hover:bg-[#FEF08A]"
                          >
                            #{tag}
                          </Link>
                        ))}
                      </div>
                      <Link
                        href={`/article/${leadArticle.slug}`}
                        className="inline-flex items-center gap-1 rounded-full border-2 border-[#2A081C] bg-[#FACC15] px-4 py-1 text-xs font-extrabold uppercase text-[#2A081C] shadow-[3px_3px_0px_#FF1E8A] transition hover:bg-white"
                      >
                        Leer chisme →
                      </Link>
                    </div>
                  </div>
                </article>

                {/* Right Column: Top 3 Tilted Y2K Polaroid Photo Cards */}
                <div className="flex flex-col justify-between gap-5 lg:col-span-5">
                  {secondaryArticles.map((art, index) => {
                    const style = getCategoryY2kStyle(art.category);
                    const tilts = ["lg:-rotate-1", "lg:rotate-1", "lg:-rotate-1"];
                    const rankColors = ["#FF1E8A", "#22D3EE", "#C084FC"];

                    return (
                      <article
                        key={art.id}
                        className={`group relative flex overflow-hidden rounded-[26px] border-[2.5px] border-[#2A081C] bg-white p-2.5 transition duration-300 hover:rotate-0 hover:-translate-y-1 ${tilts[index % 3]} ${style.cardShadow}`}
                      >
                        {/* Large Polaroid Image (50% width!) */}
                        <Link
                          href={`/article/${art.slug}`}
                          className="relative aspect-[4/3] w-40 shrink-0 overflow-hidden rounded-[18px] border-2 border-[#2A081C] bg-[#FFE4F3] sm:w-48"
                        >
                          <ArticleImage
                            src={art.image_url}
                            alt={art.title}
                            category={art.category}
                            seed={art.id}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                          />
                          <span
                            style={{ backgroundColor: rankColors[index % 3] }}
                            className="absolute left-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#2A081C] font-display text-xs font-extrabold text-white shadow-[2px_2px_0px_#2A081C]"
                          >
                            #{index + 1}
                          </span>
                        </Link>

                        {/* Compact Glam Caption */}
                        <div className="flex min-w-0 flex-1 flex-col justify-between pl-3.5 pr-1 py-1">
                          <div>
                            <span
                              className={`inline-block rounded-full border border-[#2A081C] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${style.badgeBg} ${style.badgeText}`}
                            >
                              {art.category}
                            </span>
                            <Link href={`/article/${art.slug}`} className="mt-1.5 block">
                              <h3 className="line-clamp-3 font-serif text-base font-extrabold leading-snug text-[#2A081C] transition group-hover:text-[#FF1E8A] sm:text-lg">
                                {art.title}
                              </h3>
                            </Link>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
                            {art.tags[0] ? (
                              <Link
                                href={`/?tag=${encodeURIComponent(art.tags[0])}`}
                                className="truncate rounded-full bg-[#FFE4F3] px-2.5 py-0.5 text-[11px] font-bold text-[#B80D68] hover:bg-[#FF1E8A] hover:text-white"
                              >
                                #{art.tags[0]}
                              </Link>
                            ) : (
                              <span />
                            )}
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8B5272]">
                              <Clock className="h-3 w-3" />
                              {formatShortDate(art.published_at)}
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ================= Y2K STICKER COLLAGE DIVIDER ================= */}
            {gridArticles.length > 0 && (
              <section className="mt-6">
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <SparkleStar className="h-8 w-8" color="#FF1E8A" />
                    <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#2A081C] sm:text-3xl">
                      Muro de{" "}
                      <span className="inline-block -rotate-2 rounded-2xl border-2 border-[#2A081C] bg-[#67E8F9] px-3 py-0.5 font-serif italic shadow-[4px_4px_0px_#FF1E8A]">
                        Glam & Tea
                      </span>
                    </h2>
                    <ButterflySticker className="hidden h-10 w-10 rotate-12 sm:block" />
                  </div>

                  <div className="hidden items-center gap-2 sm:flex">
                    <LipKissSticker className="h-10 w-14 -rotate-6" />
                    <span className="rounded-full border-2 border-[#2A081C] bg-[#FEF08A] px-3.5 py-1 text-xs font-extrabold uppercase text-[#2A081C]">
                      ★ 100% Visual Pop Feed ★
                    </span>
                  </div>
                </div>

                {/* Dynamic Bento Collage: More Image Than Text! */}
                <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
                  {gridArticles.map((art, idx) => {
                    const style = getCategoryY2kStyle(art.category);
                    const isPosterSpotlight = idx % 7 === 3;
                    const cardTilt =
                      idx % 3 === 0
                        ? "hover:-rotate-1"
                        : idx % 3 === 1
                          ? "hover:rotate-1"
                          : "hover:-translate-y-1.5";

                    if (isPosterSpotlight) {
                      return (
                        <article
                          key={art.id}
                          className={`group relative flex min-h-[360px] flex-col justify-end overflow-hidden rounded-[32px] border-[3px] border-[#2A081C] bg-[#2A081C] sm:col-span-2 ${style.cardShadow}`}
                        >
                          <Link
                            href={`/article/${art.slug}`}
                            className="absolute inset-0 block"
                          >
                            <ArticleImage
                              src={art.image_url}
                              alt={art.title}
                              category={art.category}
                              seed={art.id}
                              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#2A081C] via-[#2A081C]/35 to-transparent" />
                          </Link>

                          <div className="pointer-events-none absolute left-4 top-4 z-10">
                            <span
                              className={`rounded-full border-2 border-[#2A081C] px-3.5 py-1 text-xs font-extrabold uppercase ${style.badgeBg} ${style.badgeText}`}
                            >
                              ★ {art.category}
                            </span>
                          </div>
                          <div className="pointer-events-none absolute right-4 top-4 z-10">
                            <StarburstBadge
                              text={style.stickerWord}
                              bg="#FACC15"
                              className="h-16 w-16"
                            />
                          </div>

                          <div className="relative z-10 p-6">
                            <Link href={`/article/${art.slug}`}>
                              <h3 className="line-clamp-2 font-serif text-2xl font-black italic text-white drop-shadow-[0_2px_0_#2A081C] group-hover:text-[#FEF08A] sm:text-3xl">
                                {art.title}
                              </h3>
                            </Link>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap gap-1.5">
                                {art.tags.slice(0, 3).map((t) => (
                                  <Link
                                    key={t}
                                    href={`/?tag=${encodeURIComponent(t)}`}
                                    className="rounded-full border border-[#2A081C] bg-white/95 px-2.5 py-0.5 text-[11px] font-extrabold text-[#2A081C] hover:bg-[#FF1E8A] hover:text-white"
                                  >
                                    #{t}
                                  </Link>
                                ))}
                              </div>
                              <span className="text-xs font-bold text-[#FFE4F3]">
                                {formatShortDate(art.published_at)}
                              </span>
                            </div>
                          </div>
                        </article>
                      );
                    }

                    return (
                      <article
                        key={art.id}
                        className={`group flex flex-col justify-between overflow-hidden rounded-[30px] border-[2.5px] border-[#2A081C] bg-white p-3 transition duration-300 hover:-translate-y-1.5 ${cardTilt} ${style.cardShadow}`}
                      >
                        <div>
                          {/* Giant Glossy Square/Portrait Photo (75% of the card!) */}
                          <Link
                            href={`/article/${art.slug}`}
                            className="relative block aspect-[5/4] w-full overflow-hidden rounded-[22px] border-2 border-[#2A081C] bg-[#FFE4F3]"
                          >
                            <ArticleImage
                              src={art.image_url}
                              alt={art.title}
                              category={art.category}
                              seed={art.id}
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                            />
                            {/* Floating category candy badge over the photo */}
                            <span
                              className={`absolute left-3 top-3 rounded-full border-2 border-[#2A081C] px-3 py-0.5 text-[11px] font-extrabold uppercase shadow-[2px_2px_0px_#2A081C] ${style.badgeBg} ${style.badgeText}`}
                            >
                              {art.category}
                            </span>

                            {/* Mini sparkle charm in top right */}
                            <span className="absolute right-2.5 top-2.5 rounded-full border-2 border-[#2A081C] bg-white/90 p-1">
                              <SparkleStar
                                className="h-3.5 w-3.5"
                                color={idx % 2 === 0 ? "#FF1E8A" : "#22D3EE"}
                              />
                            </span>
                          </Link>

                          {/* Punchy 2-line Headline Only (No long gray text walls!) */}
                          <div className="px-2 pt-3.5 pb-1">
                            <Link href={`/article/${art.slug}`} className="block">
                              <h3 className="line-clamp-2 font-serif text-lg font-black leading-snug text-[#2A081C] transition group-hover:text-[#FF1E8A] sm:text-xl">
                                {art.title}
                              </h3>
                            </Link>
                          </div>
                        </div>

                        {/* Compact Charm Bar */}
                        <div className="mt-2 flex items-center justify-between gap-2 px-2 pb-1 pt-2">
                          <div className="flex flex-wrap gap-1.5 overflow-hidden">
                            {art.tags.slice(0, 2).map((t) => (
                              <Link
                                key={t}
                                href={`/?tag=${encodeURIComponent(t)}`}
                                className="rounded-full border border-[#2A081C] bg-[#FFF0F8] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B80D68] transition hover:bg-[#FF1E8A] hover:text-white"
                              >
                                #{t}
                              </Link>
                            ))}
                          </div>

                          <a
                            href={art.original_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={art.source_name}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#2A081C] bg-[#FEF08A] px-2.5 py-0.5 text-[11px] font-extrabold text-[#2A081C] transition hover:bg-[#67E8F9]"
                          >
                            {formatShortDate(art.published_at)}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* Extravagant Y2K Pop Club Footer */}
      <footer className="mt-16 border-t-[3px] border-[#2A081C] bg-[#2A081C] py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:flex-row">
          <div className="flex items-center gap-4">
            <HoloDiscSticker className="h-14 w-14 animate-y2k-spin shrink-0" />
            <div>
              <p className="font-display text-xl font-extrabold uppercase tracking-tight text-[#FF4DB8]">
                EL CHISME BEAUTY ★ Y2K POP EDITION
              </p>
              <p className="text-xs font-medium text-[#F5D0FE]">
                © {new Date().getFullYear()} · Tu revista digital automática con IA · XOXO ♥
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <LipKissSticker className="hidden h-10 w-14 sm:block" />
            <Link
              href="/admin"
              className="y2k-glossy-pill rounded-full border-2 border-white px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-white transition hover:scale-105"
            >
              ★ Backstage Redacción (/admin)
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
