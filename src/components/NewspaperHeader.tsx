import Link from "next/link";
import { BEAUTY_CATEGORIES } from "@/lib/types";
import { Search, SlidersHorizontal, Sparkles } from "@/components/Icons";
import {
  ButterflySticker,
  FlipPhoneSticker,
  HoloDiscSticker,
  LipKissSticker,
  SparkleStar,
  StarburstBadge,
} from "@/components/Y2kStickers";

interface NewspaperHeaderProps {
  activeCategory?: string;
  searchQuery?: string;
}

export function NewspaperHeader({
  activeCategory = "Todas",
  searchQuery = "",
}: NewspaperHeaderProps) {
  const todayFormatted = new Intl.DateTimeFormat("es-CO", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date());

  const navItems = ["Todas", ...BEAUTY_CATEGORIES];

  const tickerPhrases = [
    "★ EXCLUSIVA POP BEAUTY ★",
    "TODO EL TEA DE MAQUILLAJE & SKINCARE",
    "✦ RADAR COLOMBIA & LATAM ✦",
    "LANZAMIENTOS VIRALES Y DRAMA DE INFLUENCERS",
    "♥ GLAM 2000s EDITION ♥",
  ];

  return (
    <header className="relative overflow-hidden border-b-[3px] border-[#2A081C]">
      {/* Y2K Scrolling Ticker Bar */}
      <div className="overflow-hidden border-b-2 border-[#2A081C] bg-[#2A081C] py-2 text-xs font-extrabold tracking-widest text-white">
        <div className="animate-y2k-marquee flex items-center gap-8 whitespace-nowrap">
          {[...tickerPhrases, ...tickerPhrases, ...tickerPhrases].map((phrase, idx) => (
            <span
              key={idx}
              className={
                idx % 3 === 0
                  ? "text-[#FF4DB8]"
                  : idx % 3 === 1
                    ? "text-[#FACC15]"
                    : "text-[#67E8F9]"
              }
            >
              {phrase}
            </span>
          ))}
        </div>
      </div>

      {/* Holographic Glam Masthead */}
      <div className="y2k-holographic relative">
        {/* Decorative floating Y2K stickers in background */}
        <div className="pointer-events-none absolute -left-3 top-3 hidden opacity-95 md:block animate-y2k-float">
          <FlipPhoneSticker className="h-24 w-24 lg:h-28 lg:w-28" />
        </div>
        <div className="pointer-events-none absolute right-6 top-2 hidden opacity-95 lg:block">
          <HoloDiscSticker className="h-20 w-20 animate-y2k-spin" />
        </div>
        <div className="pointer-events-none absolute left-[20%] bottom-2 hidden lg:block">
          <ButterflySticker className="h-12 w-12 -rotate-12" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-6 sm:py-8">
          {/* Top mini bar: Date pill + Backstage Admin VIP button */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#2A081C] bg-white/90 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#2A081C] shadow-[3px_3px_0px_#22D3EE]">
              <SparkleStar className="h-3.5 w-3.5" color="#FF1E8A" />
              Edición Pop · {todayFormatted}
            </span>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#2A081C] bg-[#FACC15] px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-[#2A081C] shadow-[3px_3px_0px_#2A081C] transition hover:-translate-y-0.5 hover:bg-[#FF1E8A] hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              VIP Backstage / Admin
            </Link>
          </div>

          {/* Center Magazine Title + Lip Kiss + Search */}
          <div className="flex flex-col items-center justify-between gap-5 md:flex-row md:pl-20 lg:pr-20">
            <div className="relative text-center md:text-left">
              <Link href="/" className="group inline-flex flex-wrap items-center justify-center gap-2 md:justify-start">
                <span className="font-display text-4xl font-extrabold uppercase tracking-tight text-white y2k-text-stroke sm:text-6xl">
                  EL CHISME
                </span>
                <span className="-rotate-3 inline-block rounded-2xl border-[3px] border-[#2A081C] bg-[#FF1E8A] px-3.5 py-0.5 font-serif text-3xl font-black italic text-white shadow-[5px_5px_0px_#FACC15] transition group-hover:rotate-2 sm:text-5xl">
                  Beauty!
                </span>
              </Link>

              <div className="pointer-events-none -right-14 -top-6 hidden sm:block md:absolute">
                <LipKissSticker className="h-12 w-16 rotate-12" />
              </div>

              <p className="mt-2 inline-block rounded-full bg-[#2A081C] px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFE4F3]">
                ★ Maquillaje · Skincare · Chismes · Colombia & Pop Icons ★
              </p>
            </div>

            {/* Y2K Bubble Search */}
            <div className="flex items-center gap-3 w-full max-w-sm">
              <form action="/" method="GET" className="relative flex-1">
                {activeCategory && activeCategory !== "Todas" && (
                  <input type="hidden" name="category" value={activeCategory} />
                )}
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF1E8A]" />
                <input
                  type="search"
                  name="q"
                  defaultValue={searchQuery}
                  placeholder="Buscar chisme, marca o glow..."
                  className="w-full rounded-full border-[2.5px] border-[#2A081C] bg-white py-2.5 pl-10 pr-4 text-sm font-semibold text-[#2A081C] placeholder:text-[#A36A8B] shadow-[4px_4px_0px_#FF1E8A] focus:bg-[#FFF8FC] focus:outline-none"
                />
              </form>
              <div className="hidden sm:block shrink-0">
                <StarburstBadge text="HOT!" bg="#FACC15" className="h-14 w-14" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Candy Pill Category Bar */}
      <nav className="border-t-[2.5px] border-[#2A081C] bg-[#FFE4F3]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-3 text-xs sm:text-sm">
          {navItems.map((cat, idx) => {
            const isActive = activeCategory === cat;
            const href =
              cat === "Todas" ? "/" : `/?category=${encodeURIComponent(cat)}`;
            const pillHoverColors = [
              "hover:bg-[#FF85C8]",
              "hover:bg-[#67E8F9]",
              "hover:bg-[#E9D5FF]",
              "hover:bg-[#FEF08A]",
            ];
            const hoverClass = pillHoverColors[idx % pillHoverColors.length];

            return (
              <Link
                key={cat}
                href={href}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-[#2A081C] px-4 py-1.5 font-extrabold transition duration-200 ${
                  isActive
                    ? "y2k-glossy-pill -translate-y-0.5 text-white"
                    : `bg-white text-[#2A081C] shadow-[2px_2px_0px_#2A081C] hover:-translate-y-0.5 ${hoverClass}`
                }`}
              >
                {isActive && <Sparkles className="h-3.5 w-3.5 text-[#FACC15]" />}
                {cat}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
