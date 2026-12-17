import React from "react";
import { BeautyCategory } from "@/lib/types";

export function SparkleStar({
  className = "h-6 w-6",
  color = "#FF1E8A",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M18 1L22.2 13.8L35 18L22.2 22.2L18 35L13.8 22.2L1 18L13.8 13.8L18 1Z"
        fill={color}
        stroke="#2A081C"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="18" r="2.5" fill="#FFFFFF" />
    </svg>
  );
}

/** 2000s Hot Pink Flip Phone with glowing aqua screen & heart charm */
export function FlipPhoneSticker({ className = "h-20 w-20" }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      {/* Antenna */}
      <rect
        x="61"
        y="6"
        width="6"
        height="16"
        rx="3"
        transform="rotate(12 61 6)"
        fill="#C084FC"
        stroke="#2A081C"
        strokeWidth="2.5"
      />
      {/* Upper screen clam */}
      <g transform="rotate(10 48 34)">
        <rect
          x="30"
          y="12"
          width="36"
          height="42"
          rx="14"
          fill="#FF1E8A"
          stroke="#2A081C"
          strokeWidth="3"
        />
        <rect
          x="36"
          y="20"
          width="24"
          height="24"
          rx="6"
          fill="#67E8F9"
          stroke="#2A081C"
          strokeWidth="2.4"
        />
        {/* Gloss reflection */}
        <path
          d="M39 23H50L42 40H39V23Z"
          fill="#FFFFFF"
          fillOpacity="0.55"
        />
        {/* Pixel heart on screen */}
        <path
          d="M48 37C48 37 42 33 42 29.5C42 27.8 43.3 26.5 45 26.5C46.2 26.5 47.3 27.2 48 28.2C48.7 27.2 49.8 26.5 51 26.5C52.7 26.5 54 27.8 54 29.5C54 33 48 37 48 37Z"
          fill="#FF1E8A"
        />
      </g>
      {/* Hinge */}
      <rect
        x="29"
        y="47"
        width="36"
        height="8"
        rx="4"
        fill="#FACC15"
        stroke="#2A081C"
        strokeWidth="2.8"
      />
      {/* Lower keypad clam */}
      <g transform="rotate(-8 46 68)">
        <rect
          x="27"
          y="51"
          width="38"
          height="39"
          rx="14"
          fill="#FF66B8"
          stroke="#2A081C"
          strokeWidth="3"
        />
        {/* Keypad buttons */}
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => (
            <rect
              key={`${r}-${c}`}
              x={34 + c * 9}
              y={59 + r * 8}
              width="6"
              height="5"
              rx="2.5"
              fill="#FFF0F8"
              stroke="#2A081C"
              strokeWidth="1.6"
            />
          ))
        )}
      </g>
      {/* Floating heart charm */}
      <path
        d="M17 41C17 41 10 36.5 10 32.5C10 30.5 11.6 29 13.5 29C14.9 29 16.2 29.8 17 31C17.8 29.8 19.1 29 20.5 29C22.4 29 24 30.5 24 32.5C24 36.5 17 41 17 41Z"
        fill="#FACC15"
        stroke="#2A081C"
        strokeWidth="2.2"
      />
    </svg>
  );
}

/** Glossy Y2K Pop Star Kiss Lips Sticker */
export function LipKissSticker({ className = "h-16 w-20" }: { className?: string }) {
  return (
    <svg viewBox="0 0 110 76" fill="none" className={className} aria-hidden="true">
      {/* White sticker outline */}
      <path
        d="M10 38C22 18 38 14 55 25C72 14 88 18 100 38C86 60 70 67 55 66C40 67 24 60 10 38Z"
        fill="#FFFFFF"
        stroke="#FFFFFF"
        strokeWidth="9"
        strokeLinejoin="round"
      />
      {/* Upper lip */}
      <path
        d="M10 38C22 18 39 14 55 26C71 14 88 18 100 38C82 34 68 41 55 40C42 41 28 34 10 38Z"
        fill="#FF1E8A"
        stroke="#2A081C"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Lower lip */}
      <path
        d="M10 38C28 36 42 42 55 42C68 42 82 36 100 38C86 60 70 66 55 66C40 66 24 60 10 38Z"
        fill="#FF4DB8"
        stroke="#2A081C"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Glossy white highlight */}
      <path
        d="M36 49C43 53 56 54 68 49"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <circle cx="75" cy="47" r="2.5" fill="#FFFFFF" />
    </svg>
  );
}

/** Iridescent 2000s Pop CD / MiniDisc */
export function HoloDiscSticker({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 88 88" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="y2kCdGrad" x1="0" y1="0" x2="88" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF85C8" />
          <stop offset="30%" stopColor="#A5F3FC" />
          <stop offset="60%" stopColor="#E9D5FF" />
          <stop offset="100%" stopColor="#FEF08A" />
        </linearGradient>
      </defs>
      <circle
        cx="44"
        cy="44"
        r="39"
        fill="url(#y2kCdGrad)"
        stroke="#2A081C"
        strokeWidth="3"
      />
      {/* Iridescent rays */}
      <path
        d="M44 44L17 18A38 38 0 0 1 33 7L44 44Z"
        fill="#FFFFFF"
        fillOpacity="0.55"
      />
      <path
        d="M44 44L71 70A38 38 0 0 1 55 81L44 44Z"
        fill="#FFFFFF"
        fillOpacity="0.55"
      />
      <circle
        cx="44"
        cy="44"
        r="14"
        fill="#FF1E8A"
        stroke="#2A081C"
        strokeWidth="2.8"
      />
      <circle
        cx="44"
        cy="44"
        r="6"
        fill="#FFF2FA"
        stroke="#2A081C"
        strokeWidth="2.5"
      />
    </svg>
  );
}

/** Y2K Hair Butterfly Clip */
export function ButterflySticker({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 88 80" fill="none" className={className} aria-hidden="true">
      <path
        d="M44 38C33 14 8 10 8 30C8 43 24 47 36 45C22 50 14 63 24 71C33 77 41 64 44 51C47 64 55 77 64 71C74 63 66 50 52 45C64 47 80 43 80 30C80 10 55 14 44 38Z"
        fill="#C084FC"
        stroke="#2A081C"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="29" r="5" fill="#67E8F9" stroke="#2A081C" strokeWidth="2" />
      <circle cx="64" cy="29" r="5" fill="#67E8F9" stroke="#2A081C" strokeWidth="2" />
      <rect
        x="41"
        y="24"
        width="6"
        height="34"
        rx="3"
        fill="#FACC15"
        stroke="#2A081C"
        strokeWidth="2.4"
      />
    </svg>
  );
}

/** 12-Point 2000s Magazine Starburst Sticker */
export function StarburstBadge({
  text,
  bg = "#FACC15",
  textColor = "#2A081C",
  className = "h-20 w-20",
}: {
  text: string;
  bg?: string;
  textColor?: string;
  className?: string;
}) {
  return (
    <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
      <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[3px_3px_0px_#2A081C]">
        <polygon
          points="50,2 61,18 79,9 81,28 98,32 88,49 98,66 80,71 78,90 60,82 50,98 40,82 22,90 20,71 2,66 12,49 2,32 19,28 21,9 39,18"
          fill={bg}
          stroke="#2A081C"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
      <span
        style={{ color: textColor }}
        className="absolute inset-0 flex items-center justify-center px-2 text-center font-display text-[11px] font-extrabold uppercase leading-none tracking-tight -rotate-6"
      >
        {text}
      </span>
    </div>
  );
}

export function getCategoryY2kStyle(category: BeautyCategory): {
  badgeBg: string;
  badgeText: string;
  cardShadow: string;
  accentBorder: string;
  stickerWord: string;
} {
  switch (category) {
    case "Polémicas y Chismes":
      return {
        badgeBg: "bg-[#FACC15]",
        badgeText: "text-[#2A081C]",
        cardShadow: "shadow-[7px_7px_0px_#FF1E8A]",
        accentBorder: "border-[#FF1E8A]",
        stickerWord: "HOT TEA!",
      };
    case "Maquillaje":
      return {
        badgeBg: "bg-[#FF1E8A]",
        badgeText: "text-white",
        cardShadow: "shadow-[7px_7px_0px_#C084FC]",
        accentBorder: "border-[#FF1E8A]",
        stickerWord: "GLAM!",
      };
    case "Skincare":
      return {
        badgeBg: "bg-[#22D3EE]",
        badgeText: "text-[#2A081C]",
        cardShadow: "shadow-[7px_7px_0px_#22D3EE]",
        accentBorder: "border-[#22D3EE]",
        stickerWord: "GLOW!",
      };
    case "Cuidado Capilar":
      return {
        badgeBg: "bg-[#C084FC]",
        badgeText: "text-[#2A081C]",
        cardShadow: "shadow-[7px_7px_0px_#A855F7]",
        accentBorder: "border-[#A855F7]",
        stickerWord: "HAIR VIP",
      };
    case "Lanzamientos":
      return {
        badgeBg: "bg-[#FB7185]",
        badgeText: "text-white",
        cardShadow: "shadow-[7px_7px_0px_#FACC15]",
        accentBorder: "border-[#FB7185]",
        stickerWord: "NEW DROP!",
      };
    case "Marcas LATAM":
      return {
        badgeBg: "bg-gradient-to-r from-[#FF1E8A] via-[#FACC15] to-[#22D3EE]",
        badgeText: "text-[#2A081C]",
        cardShadow: "shadow-[7px_7px_0px_#FF1E8A]",
        accentBorder: "border-[#FF1E8A]",
        stickerWord: "ICONO CO!",
      };
    default:
      return {
        badgeBg: "bg-[#A855F7]",
        badgeText: "text-white",
        cardShadow: "shadow-[7px_7px_0px_#38BDF8]",
        accentBorder: "border-[#A855F7]",
        stickerWord: "POP ICON",
      };
  }
}
