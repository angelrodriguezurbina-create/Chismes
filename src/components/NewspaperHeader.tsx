import Link from "next/link";
import { BEAUTY_CATEGORIES } from "@/lib/types";
import { Search, SlidersHorizontal } from "@/components/Icons";

interface NewspaperHeaderProps {
  activeCategory?: string;
  searchQuery?: string;
}

export function NewspaperHeader({
  activeCategory = "Todas",
  searchQuery = "",
}: NewspaperHeaderProps) {
  const todayFormatted = new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const navItems = ["Todas", ...BEAUTY_CATEGORIES];

  return (
    <header className="border-b-2 border-[#141414] bg-[#FAF8F5]">
      {/* Top utility bar */}
      <div className="border-b border-[#E5E0D8] bg-[#F3EFE8]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs text-[#55504A]">
          <span className="capitalize">{todayFormatted} · Edición Digital Continua</span>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline">
              Actualización automática cada 6 horas
            </span>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded border border-[#D4CEC3] bg-white px-2.5 py-0.5 font-medium text-[#141414] transition hover:border-[#8B1E3F] hover:text-[#8B1E3F]"
            >
              <SlidersHorizontal className="h-3 w-3" />
              Redacción / Admin
            </Link>
          </div>
        </div>
      </div>

      {/* Masthead */}
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="text-center md:text-left">
            <Link href="/" className="group inline-block">
              <h1 className="font-serif text-4xl font-bold tracking-tight text-[#141414] sm:text-5xl">
                EL CHISME <span className="text-[#8B1E3F]">BEAUTY</span>
              </h1>
            </Link>
            <p className="mt-1 text-xs uppercase tracking-[0.2em] text-[#6A645C]">
              Periodismo de Belleza · Skincare · Maquillaje · Radar LATAM & Global
            </p>
          </div>

          <form action="/" method="GET" className="w-full max-w-xs">
            {activeCategory && activeCategory !== "Todas" && (
              <input type="hidden" name="category" value={activeCategory} />
            )}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A736A]" />
              <input
                type="search"
                name="q"
                defaultValue={searchQuery}
                placeholder="Buscar marca, polémica o tendencia..."
                className="w-full rounded-sm border border-[#D4CEC3] bg-white py-2 pl-9 pr-3 text-sm text-[#141414] placeholder:text-[#8B847A] focus:border-[#8B1E3F] focus:outline-none"
              />
            </div>
          </form>
        </div>
      </div>

      {/* Category Bar */}
      <nav className="border-t border-[#E5E0D8] bg-white/70">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 text-sm">
          {navItems.map((cat) => {
            const isActive = activeCategory === cat;
            const href =
              cat === "Todas"
                ? "/"
                : `/?category=${encodeURIComponent(cat)}`;
            return (
              <Link
                key={cat}
                href={href}
                className={`whitespace-nowrap rounded-sm px-3 py-1.5 font-medium transition ${
                  isActive
                    ? "bg-[#8B1E3F] text-white"
                    : "text-[#3D3934] hover:bg-[#EFEAE1] hover:text-[#141414]"
                }`}
              >
                {cat}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
