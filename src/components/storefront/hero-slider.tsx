"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Slide {
  id: number;
  image: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
}

const SLIDES: Slide[] = [
  {
    id: 1,
    image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=2000&q=85",
    title: "The Royal Oud",
    subtitle: "Aged Cambodian Agarwood & Smoked Amber",
    ctaText: "Discover Collection",
    ctaLink: "/shop?category=oriental-oud",
  },
  {
    id: 2,
    image: "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=2000&q=85",
    title: "Velvet Taif Rose",
    subtitle: "Damask Rose Petals & Golden Saffron",
    ctaText: "Explore Florals",
    ctaLink: "/shop?category=floral-rose",
  },
  {
    id: 3,
    image: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=2000&q=85",
    title: "Nocturnal Amber",
    subtitle: "Smoked Cedarwood & Rich Tuscan Leather",
    ctaText: "Explore Woody",
    ctaLink: "/shop?category=woody-amber",
  },
  {
    id: 4,
    image: "https://images.unsplash.com/photo-1615397349754-cfa2066a298e?auto=format&fit=crop&w=2000&q=85",
    title: "Artisanal Pure Oils",
    subtitle: "Alcohol-Free Concentrated Extraits",
    ctaText: "Shop Attars",
    ctaLink: "/shop?category=attar-pure-oils",
  },
];

export function HeroSlider() {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const nextSlide = useCallback(() => {
    setCurrent((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  // Smooth auto slide every 5 seconds (pauses on hover)
  useEffect(() => {
    if (isPaused) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      nextSlide();
    }, 5000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [nextSlide, isPaused]);

  return (
    <section
      className="relative w-full h-[78vh] sm:h-[84vh] overflow-hidden bg-charcoal text-white select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Fragrance Showcase Carousel"
    >
      {/* Background Slides with Silky Smooth Fade */}
      {SLIDES.map((slide, idx) => {
        const isActive = idx === current;
        return (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-all duration-1000 ease-in-out ${
              isActive
                ? "opacity-100 scale-100 z-1"
                : "opacity-0 scale-105 pointer-events-none"
            }`}
          >
            <Image
              src={slide.image}
              alt={slide.title}
              fill
              priority={idx === 0}
              sizes="100vw"
              className="object-cover object-center"
            />
            {/* Cinematic dark luxury gradient overlay */}
            <div className="absolute inset-0 bg-black/45" />
            <div className="absolute inset-0 bg-linear-to-t from-black/85 via-transparent to-black/35" />
          </div>
        );
      })}

      {/* Clean Minimalist Hero Content */}
      <div className="relative z-10 h-full max-w-5xl mx-auto px-6 flex flex-col items-center justify-center text-center">
        {SLIDES.map((slide, idx) => {
          const isActive = idx === current;
          return (
            <div
              key={slide.id}
              className={`flex flex-col items-center transition-all duration-700 ease-out ${
                isActive
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4 absolute pointer-events-none"
              }`}
            >
              <h1 className="font-serif text-4xl sm:text-6xl md:text-7xl font-light tracking-wide text-white drop-shadow-md">
                {slide.title}
              </h1>

              <p className="mt-4 text-sm sm:text-lg text-white/80 font-light tracking-wider max-w-xl">
                {slide.subtitle}
              </p>

              <div className="mt-8">
                <Link
                  href={slide.ctaLink}
                  className="inline-block px-8 py-3.5 bg-white text-black hover:bg-gold hover:text-black text-xs uppercase tracking-[0.25em] font-medium transition-all duration-300 shadow-lg hover:scale-105"
                >
                  {slide.ctaText}
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modern Minimal Navigation Arrows */}
      <button
        onClick={prevSlide}
        aria-label="Previous slide"
        className="group absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-black/30 hover:bg-black/70 text-white/80 hover:text-white transition-all duration-300 backdrop-blur-xs border border-white/10 hover:border-gold/50"
      >
        <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6 transition-transform group-hover:-translate-x-0.5" />
      </button>

      <button
        onClick={nextSlide}
        aria-label="Next slide"
        className="group absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-black/30 hover:bg-black/70 text-white/80 hover:text-white transition-all duration-300 backdrop-blur-xs border border-white/10 hover:border-gold/50"
      >
        <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6 transition-transform group-hover:translate-x-0.5" />
      </button>

      {/* Modern Slide Indicators (Dots / Dashes) */}
      <div className="absolute bottom-6 inset-x-0 z-20 flex items-center justify-center gap-2.5">
        {SLIDES.map((slide, idx) => (
          <button
            key={slide.id}
            onClick={() => setCurrent(idx)}
            aria-label={`Go to slide ${idx + 1}`}
            className="py-2 px-1 focus:outline-hidden"
          >
            <span
              className={`block h-1 transition-all duration-500 rounded-full ${
                idx === current
                  ? "w-8 bg-gold shadow-xs shadow-gold"
                  : "w-2.5 bg-white/40 hover:bg-white/70"
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
