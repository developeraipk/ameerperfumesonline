"use client";

import { useState } from "react";
import Image from "next/image";

interface ProductGalleryProps {
  images: Array<{ id?: string; url: string; altText?: string | null; isPrimary?: boolean }>;
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const fallback = "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80";
  const displayImages = images.length > 0 ? images : [{ url: fallback, altText: productName }];
  const [activeIndex, setActiveIndex] = useState(0);

  const activeImage = displayImages[activeIndex] || displayImages[0];

  return (
    <div className="flex flex-col-reverse lg:flex-row gap-4">
      {/* Thumbnails */}
      {displayImages.length > 1 && (
        <div className="flex lg:flex-col gap-3 overflow-x-auto lg:overflow-y-auto shrink-0 pb-2 lg:pb-0">
          {displayImages.map((img, idx) => (
            <button
              key={img.id || idx}
              onClick={() => setActiveIndex(idx)}
              className={`relative h-20 w-20 bg-surface-warm border transition-all shrink-0 ${
                activeIndex === idx
                  ? "border-gold ring-1 ring-gold opacity-100"
                  : "border-border opacity-70 hover:opacity-100"
              }`}
            >
              <Image
                src={img.url}
                alt={img.altText || `${productName} view ${idx + 1}`}
                fill
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Main Feature Display */}
      <div className="relative aspect-4/5 w-full bg-surface-warm border border-border overflow-hidden flex-1">
        <Image
          src={activeImage.url}
          alt={activeImage.altText || productName}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover transition-all duration-500 ease-out"
        />
      </div>
    </div>
  );
}
