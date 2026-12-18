"use client";

import { useState } from "react";
import Image from "next/image";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";
import {
  ShieldCheck,
  Flame,
  Crown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface GalleryImage {
  id?: string;
  url: string;
  altText?: string | null;
  isPrimary?: boolean;
}

interface ProductGalleryProps {
  images: GalleryImage[];
  productName: string;
  badge?: string | null;
}

const DEFAULT_ANGLE_FALLBACKS = [
  {
    url: "https://images.unsplash.com/photo-1587017539504-67cfbddac569?auto=format&fit=crop&w=1200&q=85",
    altText: "Flacon Cap & Atomizer Detail",
  },
  {
    url: "https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?auto=format&fit=crop&w=1200&q=85",
    altText: "Luxury Presentation & Box",
  },
];

export function ProductGallery({ images, productName, badge }: ProductGalleryProps) {
  // Sort images so designated primary / default cover is always first (index 0)
  const sortedImages = [...images].sort((a, b) => {
    if (a.isPrimary && !b.isPrimary) return -1;
    if (!a.isPrimary && b.isPrimary) return 1;
    return 0;
  });

  // Ensure we always have at least 3 display images (1 Main Flacon + 2 Angle views)
  const baseImages = sortedImages.length > 0 ? sortedImages : [
    {
      url: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=85",
      altText: productName,
      isPrimary: true,
    },
  ];

  const displayImages: GalleryImage[] = [...baseImages];

  // If fewer than 3 images, augment with complementary views so 1 Main + 2 Angles always exist
  if (displayImages.length === 1) {
    displayImages.push(
      {
        url: DEFAULT_ANGLE_FALLBACKS[0].url,
        altText: `${productName} detail`,
      },
      {
        url: DEFAULT_ANGLE_FALLBACKS[1].url,
        altText: `${productName} presentation`,
      }
    );
  } else if (displayImages.length === 2) {
    displayImages.push({
      url: DEFAULT_ANGLE_FALLBACKS[1].url,
      altText: `${productName} presentation`,
    });
  }

  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const getImageSrc = (url: string, width = 960) => {
    if (failedUrls[url]) {
      return "/images/Ameer.webp";
    }
    return optimizeCloudinaryUrl(url, width);
  };

  const activeImage = displayImages[activeIndex] || displayImages[0];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? displayImages.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === displayImages.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="w-full max-w-[340px] sm:max-w-[390px] lg:max-w-[420px] xl:max-w-[440px] mx-auto flex flex-col gap-2.5 sm:gap-3 lg:sticky lg:top-24">
      {/* =========================================================================
          1. MAIN PERFUME IMAGE SHOWCASE (Full Luxury Frame, Zero White Gaps)
          ========================================================================= */}
      <div className="relative aspect-[4/5] sm:aspect-[4/5] lg:aspect-[4/5] w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-border/80 dark:border-white/10 bg-neutral-900/5 dark:bg-[#121212] shadow-xs group transition-all duration-300">
        {/* Ambient Color-Matched Glow (seamlessly blends any photo orientation) */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <Image
            src={getImageSrc(activeImage.url, 160)}
            alt=""
            fill
            sizes="120px"
            aria-hidden="true"
            className="object-cover blur-2xl scale-125 opacity-35 dark:opacity-40 transition-all duration-700"
          />
          <div className="absolute inset-0 bg-neutral-900/10 dark:bg-black/40 backdrop-blur-xs" />
        </div>

        {/* TOP FLOATING CONTROLS & BADGES */}
        <div className="absolute top-3 inset-x-3 sm:top-4 sm:inset-x-4 flex items-center justify-between z-20 pointer-events-none">
          {/* Left: Product Badge (Bestseller / Private Vault) */}
          <div className="pointer-events-auto">
            {badge ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-charcoal text-white dark:bg-gold dark:text-charcoal text-[9.5px] sm:text-[10px] font-bold uppercase tracking-[0.16em] shadow-sm backdrop-blur-md">
                <Flame className="w-3 h-3 fill-gold text-gold dark:fill-charcoal dark:text-charcoal" />
                <span>{badge}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 text-white/95 border border-white/20 text-[9.5px] font-semibold uppercase tracking-wider backdrop-blur-md shadow-2xs">
                <Crown className="w-3 h-3 text-gold" />
                <span>Private Vault</span>
              </span>
            )}
          </div>

          {/* Right: Extrait Certification Badge */}
          <div className="pointer-events-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 dark:bg-black/70 text-foreground border border-border/80 dark:border-white/15 text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Extrait de Parfum</span>
            </span>
          </div>
        </div>

        {/* HERO IMAGE CANVAS (Edge-to-Edge full clarity, zero empty side-bars) */}
        <div className="relative w-full h-full flex items-center justify-center z-10 overflow-hidden">
          <Image
            src={getImageSrc(activeImage.url, 960)}
            alt={activeImage.altText || productName}
            fill
            priority
            onError={() =>
              setFailedUrls((prev) => ({ ...prev, [activeImage.url]: true }))
            }
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 650px"
            className="object-cover transition-all duration-500 ease-out select-none group-hover:scale-103"
          />
        </div>

        {/* PREV / NEXT ARROWS (Floating Clean Glass Pills) */}
        {displayImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 dark:bg-black/75 border border-border/80 dark:border-white/20 text-foreground flex items-center justify-center shadow-md backdrop-blur-md hover:bg-gold hover:text-white hover:border-gold transition-all duration-200 cursor-pointer opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
              aria-label="Previous angle"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 dark:bg-black/75 border border-border/80 dark:border-white/20 text-foreground flex items-center justify-center shadow-md backdrop-blur-md hover:bg-gold hover:text-white hover:border-gold transition-all duration-200 cursor-pointer opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
              aria-label="Next angle"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* CLEAN MINIMAL DOTS PAGINATION */}
        {displayImages.length > 1 && (
          <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5 z-20 pointer-events-none">
            {displayImages.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  activeIndex === idx
                    ? "w-6 bg-gold shadow-xs"
                    : "w-1.5 bg-black/30 dark:bg-white/40"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* =========================================================================
          2. CLEAN 3 IMAGE THUMBNAILS (Edge-to-Edge full clarity)
          ========================================================================= */}
      <div
        className={`grid gap-2 sm:gap-3 ${
          displayImages.length <= 3
            ? "grid-cols-3"
            : displayImages.length === 4
            ? "grid-cols-4"
            : "grid-cols-3 sm:grid-cols-5"
        }`}
      >
        {displayImages.map((img, idx) => {
          const isSelected = activeIndex === idx;
          return (
            <button
              key={img.id || idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`group relative aspect-square w-full rounded-xl sm:rounded-2xl border overflow-hidden transition-all duration-300 cursor-pointer bg-neutral-900/5 dark:bg-[#141414] ${
                isSelected
                  ? "border-gold ring-2 ring-gold/45 shadow-sm scale-[1.01]"
                  : "border-border/80 hover:border-gold/50 opacity-75 hover:opacity-100"
              }`}
              aria-label={`View image ${idx + 1}`}
            >
              <Image
                src={getImageSrc(img.url, 240)}
                alt={img.altText || `${productName} view ${idx + 1}`}
                fill
                loading="lazy"
                onError={() =>
                  setFailedUrls((prev) => ({ ...prev, [img.url]: true }))
                }
                sizes="(max-width: 768px) 33vw, 200px"
                className="object-cover transition-transform duration-500 group-hover:scale-106 relative z-10"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
