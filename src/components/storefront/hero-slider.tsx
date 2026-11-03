"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight, Truck, ShieldCheck, Banknote } from "lucide-react";

export interface HeroSlideData {
  id: number;
  eyebrow: string;
  headlineLine1: string;
  headlineLine2: string;
  scriptText: string;
  description: string;
  badgeTop: string;
  badgeMiddle: string;
  badgeBottom: string;
  image: string;
  primaryCtaText: string;
  primaryCtaLink: string;
  secondaryCtaText: string;
  secondaryCtaLink: string;
}

const SLIDES: HeroSlideData[] = [
  {
    id: 1,
    eyebrow: "WELCOME TO AMEER PERFUMES",
    headlineLine1: "TIMELESS.",
    headlineLine2: "FOR CONNOISSEURS.",
    scriptText: "Best Quality, Artisanal Scents!",
    description:
      "Discover a curated selection of top-quality handcrafted fragrances formulated with aged Cambodian agarwood, Taif rose, and warm amber for South Asian climates.",
    badgeTop: "EXTRAIT",
    badgeMiddle: "35%",
    badgeBottom: "OIL CONCENTRATE",
    image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=85",
    primaryCtaText: "SHOP NOW",
    primaryCtaLink: "/shop",
    secondaryCtaText: "EXPLORE COLLECTIONS",
    secondaryCtaLink: "/shop?sort=featured",
  },
  {
    id: 2,
    eyebrow: "HARVEST 2026 PRIVATE RESERVE",
    headlineLine1: "VELVET ROSE.",
    headlineLine2: "PURE RADIANCE.",
    scriptText: "Hand-Harvested Taif Damask Petals!",
    description:
      "Hand-gathered at dawn in mountain valleys. An opulent bloom of velvety rose absolute grounded by Kashmiri saffron and creamy Mysore sandalwood.",
    badgeTop: "PRIVATE",
    badgeMiddle: "TAIF",
    badgeBottom: "MOUNTAIN RESERVE",
    image: "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=1200&q=85",
    primaryCtaText: "SHOP FLORALS",
    primaryCtaLink: "/shop?category=floral-rose",
    secondaryCtaText: "VIEW LOOKBOOK",
    secondaryCtaLink: "/about",
  },
  {
    id: 3,
    eyebrow: "SIGNATURE NOCTURNE COLLECTION",
    headlineLine1: "SMOKED WOODS.",
    headlineLine2: "RICH AMBER.",
    scriptText: "14+ Hours Unrivaled Silage!",
    description:
      "A commanding evening presence. Virginian cedarwood, birch tar, crushed cardamom, and animalic Tuscan leather accords for nocturnal sophistication.",
    badgeTop: "NOCTURNE",
    badgeMiddle: "14H+",
    badgeBottom: "LONG LASTING",
    image: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1200&q=85",
    primaryCtaText: "SHOP WOODY",
    primaryCtaLink: "/shop?category=woody-amber",
    secondaryCtaText: "VIEW BESTSELLERS",
    secondaryCtaLink: "/shop?sort=bestseller",
  },
  {
    id: 4,
    eyebrow: "HERITAGE COPPER STILLS",
    headlineLine1: "PURE ATTARS.",
    headlineLine2: "ZERO ALCOHOL.",
    scriptText: "Hydro-Distilled in Traditional Degs!",
    description:
      "Non-alcoholic concentrated perfume oils matured for ninety days. Sourced from Assam agarwood and wild vetiver for intimate, eternal skin longevity.",
    badgeTop: "100%",
    badgeMiddle: "PURE",
    badgeBottom: "ATTAR CONCENTRATE",
    image: "https://images.unsplash.com/photo-1615397349754-cfa2066a298e?auto=format&fit=crop&w=1200&q=85",
    primaryCtaText: "SHOP ATTARS",
    primaryCtaLink: "/shop?category=attar-pure-oils",
    secondaryCtaText: "DISCOVER THE HOUSE",
    secondaryCtaLink: "/about",
  },
];

const AUTOPLAY_INTERVAL = 6000; // 6 seconds

export function HeroSlider() {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const nextSlide = useCallback(() => {
    setCurrent((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      nextSlide();
    }, AUTOPLAY_INTERVAL);

    return () => clearInterval(timer);
  }, [nextSlide, isPaused]);

  return (
    <section
      className="relative w-full overflow-hidden bg-[#faf8f5] dark:bg-[#0c0c0b] text-foreground transition-colors py-10 sm:py-14 lg:py-18 select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Storefront Hero Slider"
    >
      {/* Subtle Luxury Ambient Radial Lighting */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] rounded-full bg-gold/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-[400px] h-[400px] rounded-full bg-gold/5 blur-[100px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="relative min-h-[520px] sm:min-h-[580px] lg:min-h-[620px] flex items-center">
          
          {/* Slides Loop */}
          {SLIDES.map((slide, idx) => {
            const isActive = idx === current;
            return (
              <div
                key={slide.id}
                className={`w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center transition-all duration-700 ease-in-out ${
                  isActive
                    ? "opacity-100 translate-x-0 z-10"
                    : "opacity-0 absolute pointer-events-none -translate-x-4"
                }`}
              >
                {/* LEFT COLUMN: Modern Editorial Content Matching Reference Screenshot */}
                <div className="lg:col-span-7 flex flex-col justify-center text-left pt-4 lg:pt-0">
                  {/* Eyebrow Tag */}
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gold/10 border border-gold/25 text-gold-dark dark:text-gold text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-semibold mb-4 self-start">
                    <span>{slide.eyebrow}</span>
                  </div>

                  {/* High-Impact Headline (2 Lines) */}
                  <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-sans font-black tracking-tight text-[#141414] dark:text-white leading-[1.05]">
                    <span className="block">{slide.headlineLine1}</span>
                    <span className="block">{slide.headlineLine2}</span>
                  </h1>

                  {/* Cursive / Script Accent Line */}
                  <p className="mt-2 text-2xl sm:text-3xl font-serif italic text-gold-dark dark:text-gold font-normal">
                    {slide.scriptText}
                  </p>

                  {/* Clear Description Paragraph */}
                  <p className="mt-4 text-xs sm:text-sm md:text-base text-muted font-light leading-relaxed max-w-xl">
                    {slide.description}
                  </p>

                  {/* Two Buttons Side by Side */}
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <Link
                      href={slide.primaryCtaLink}
                      className="group inline-flex items-center gap-2.5 px-8 py-3.5 bg-[#141414] dark:bg-white text-white dark:text-black text-xs uppercase tracking-[0.2em] font-semibold rounded-full hover:bg-gold hover:text-black dark:hover:bg-gold transition-all duration-300 shadow-md hover:shadow-xl"
                    >
                      <span>{slide.primaryCtaText}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </Link>

                    <Link
                      href={slide.secondaryCtaLink}
                      className="inline-flex items-center px-7 py-3.5 border border-border/80 dark:border-white/20 bg-surface/60 backdrop-blur-xs text-foreground text-xs uppercase tracking-[0.2em] font-semibold rounded-full hover:border-gold hover:text-gold hover:bg-surface transition-all duration-300 shadow-xs"
                    >
                      {slide.secondaryCtaText}
                    </Link>
                  </div>

                  {/* Three Value Badges in Row Below Buttons */}
                  <div className="mt-12 pt-8 border-t border-border/60 grid grid-cols-1 sm:grid-cols-3 gap-5 text-left">
                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-surface/70 border border-border/60 shadow-xs">
                      <div className="p-2 rounded-xl bg-gold/10 text-gold-dark dark:text-gold shrink-0">
                        <Truck className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                          FREE SHIPPING
                        </h4>
                        <p className="text-[11px] text-muted">On orders over Rs. 5,000</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-surface/70 border border-border/60 shadow-xs">
                      <div className="p-2 rounded-xl bg-gold/10 text-gold-dark dark:text-gold shrink-0">
                        <ShieldCheck className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                          PURE EXTRAIT
                        </h4>
                        <p className="text-[11px] text-muted">35% Oil Concentration</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-surface/70 border border-border/60 shadow-xs">
                      <div className="p-2 rounded-xl bg-gold/10 text-gold-dark dark:text-gold shrink-0">
                        <Banknote className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                          CASH ON DELIVERY
                        </h4>
                        <p className="text-[11px] text-muted">Across Pakistan</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: Clean Studio Product Display with Floating Round Badge */}
                <div className="lg:col-span-5 relative flex items-center justify-center">
                  <div className="relative w-full max-w-md aspect-4/5 sm:aspect-square lg:aspect-4/5 rounded-3xl overflow-hidden bg-surface-warm/40 border border-border/70 shadow-xl">
                    <Image
                      src={slide.image}
                      alt={slide.headlineLine1}
                      fill
                      priority={idx === 0}
                      sizes="(max-width: 1024px) 100vw, 45vw"
                      className="object-cover transition-transform duration-700 hover:scale-105"
                    />

                    {/* Floating Circular Badge (like "UP TO 50% OFF" in screenshot) */}
                    <div className="absolute top-6 left-6 z-10 w-22 h-22 sm:w-24 sm:h-24 rounded-full bg-[#141414] text-white flex flex-col items-center justify-center text-center p-2 shadow-2xl border-2 border-gold/40">
                      <span className="text-[8px] uppercase tracking-widest text-gold font-semibold">
                        {slide.badgeTop}
                      </span>
                      <span className="text-xl sm:text-2xl font-black leading-none my-0.5">
                        {slide.badgeMiddle}
                      </span>
                      <span className="text-[7.5px] uppercase tracking-wider text-white/80 font-medium">
                        {slide.badgeBottom}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Minimalist Circular Navigation Arrows */}
        <button
          onClick={prevSlide}
          aria-label="Previous slide"
          className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center bg-surface/90 hover:bg-surface text-foreground hover:text-gold border border-border shadow-md transition-all duration-200"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          onClick={nextSlide}
          aria-label="Next slide"
          className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center bg-surface/90 hover:bg-surface text-foreground hover:text-gold border border-border shadow-md transition-all duration-200"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Centered Pagination Dots (Active is Gold Pill, like Reference Image) */}
        <div className="flex items-center justify-center gap-2 pt-6">
          {SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              onClick={() => setCurrent(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className="p-1 focus:outline-hidden"
            >
              <span
                className={`block h-2 transition-all duration-300 rounded-full ${
                  idx === current
                    ? "w-7 bg-gold-dark dark:bg-gold shadow-xs"
                    : "w-2 bg-muted/30 hover:bg-muted/60"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
