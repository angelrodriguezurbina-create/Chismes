import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans, Syne } from "next/font/google";
import "./globals.css";

const syne = Syne({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const playfair = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  style: ["normal", "italic"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "El Chisme Beauty ★ Tu Revista Pop Y2K de Maquillaje, Skincare y Drama",
  description:
    "El burn book digital más glam de belleza: lanzamientos, chismes virales, marcas colombianas e internacionales.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${syne.variable} ${playfair.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="y2k-bg min-h-full flex flex-col text-[#2A081C] font-sans selection:bg-[#FF1E8A] selection:text-white">
        {children}
      </body>
    </html>
  );
}
