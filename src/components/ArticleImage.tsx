"use client";

import { useState } from "react";
import { getFallbackImageForArticle } from "@/lib/images";
import { BeautyCategory } from "@/lib/types";

interface ArticleImageProps {
  src: string | null;
  alt: string;
  category: BeautyCategory;
  seed: number | string;
  className?: string;
}

export function ArticleImage({
  src,
  alt,
  category,
  seed,
  className = "h-full w-full object-cover",
}: ArticleImageProps) {
  const fallback = getFallbackImageForArticle(category, seed);
  const [currentSrc, setCurrentSrc] = useState<string>(src || fallback);

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => {
        if (currentSrc !== fallback) {
          setCurrentSrc(fallback);
        }
      }}
      className={className}
    />
  );
}
