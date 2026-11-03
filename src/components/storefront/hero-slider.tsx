"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles, Pause, Play } from "lucide-react";

export interface LuxurySlide {
  id: number;
  image: string;
  badge: string;
  name: string;
  subtitle: string;
  description: string;
  notes: string[];
  ctaText: string;
  ctaLink: string;
}

const SLIDES: LuxurySlide[] = [
  {
    id: 1,
    image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=2000&q=85",
    badge: "Private Reserve • Extrait de Parfum",
    name: "Oud Royale",
    subtitle: "Aged Cambodian Agarwood & Smoked Amber",
    description:
      "Distilled from wild centenarian trees, enveloped in warm bourbon vanilla, Taif rose, and resinous amber for unmatched projection.",
    notes: ["Cambodian Oud", "Smoked Amber", "Bourbon Vanilla"],
    ctaText: "Discover Oud Royale",
    ctaLink: "/products/oud-royale",
  },
  {
    id: 2,
    image: "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=2000&q=85",
    badge: "Harvest 2026 • Floral Extrait",
    name: "Imperial Rose",
    subtitle: "Mountain Damask Rose & Kashmiri Saffron",
    description:
      "Hand-harvested at dawn in high-altitude mountain valleys. An opulent bloom of velvety rose absolute grounded by creamy Mysore sandalwood.",
    notes: ["Taif Damask Rose", "Kashmiri Saffron", "Mysore Sandalwood"],
    ctaText: "Discover Imperial Rose",
    ctaLink: "/products/imperial-rose",
  },
  {
    id: 3,
    image: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=2000&q=85",
    badge: "Signature Nocturne • Intense Edition",
    name: "Velvet Amber",
    subtitle: "Virginian Cedarwood & Smoked Leather",
    description:
      "A commanding evening silhouette. Dry cedarwood accords, smoked birch tar, and crushed cardamom formulated for 14+ hours of persistence.",
    notes: ["Golden Amber", "Smoked Birch Tar", "Tuscan Leather"],
    ctaText: "Discover Velvet Amber",
    ctaLink: "/products/velvet-amber",
  },
  {
    id: 4,
    image: "https://images.unsplash.com/photo-1615397349754-cfa2066a298e?auto=format&fit=crop&w=2000&q=85",
    badge: "Artisanal Stills • 100% Pure Concentrate",
    name: "Assam Pure Attar",
    subtitle: "Alcohol-Free Artisanal Hydro-Distillate",
    description:
      "Matured for 90 days in traditional copper degs. Ancient, intimate, and concentrated for unprecedented longevity on warm skin.",
    notes: ["Wild Assam Agarwood", "Sacred Vetiver", "White Amber"],
    ctaText: "Explore Pure Attars",
    ctaLink: "/products/musk-al-ameer",
  },
];

const AUTOPLAY_DURATION = 6000; // 6 seconds per slide

export function HeroSlider() {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const nextSlide = useCallback(() => {
    setCurrent((prev) => (prev + 1) % SLIDES.length);
    setProgress(0);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
    setProgress(0);
  }, []);

  const goToSlide = (index: number) => {
    setCurrent(index);
    setProgress(0);
  };

  // Pure state interval progress loop
  useEffect(() => {
    if (isPaused) return;

    const intervalMs = 60;
    const increment = (100 / (AUTOPLAY_DURATION / intervalMs));

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setCurrent((c) => (c + 1) % SLIDES.length);
          return 0;
        }
        return Math.min(prev + increment, 100);
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isPaused]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prevSlide();
      if (e.key === "ArrowRight") nextSlide();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [prevSlide, nextSlide]);

  return (
    <section
      className="relative w-full h-[82vh] sm:h-[88vh] overflow-hidden bg-charcoal text-white select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Artisanal Fragrance Showcase"
    >
      {/* Background Slides with Slow Cinematic Ken-Burns Crossfade */}
      {SLIDES.map((slide, idx) => {
        const isActive = idx === current;
        return (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-all duration-1200 ease-in-out ${
              isActive
                ? "opacity-100 scale-100 z-1"
                : "opacity-0 scale-105 pointer-events-none"
            }`}
          >
            <Image
              src={slide.image}
              alt={slide.name}
              fill
              priority={idx === 0}
              sizes="100vw"
              className="object-cover object-center"
            />
            {/* Multi-tier luxury darkening & vignette */}
            <div className="absolute inset-0 bg-black/45" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/50" />
            <div className="absolute inset-0 bg-radial-[circle_at_center,transparent_0%,rgba(0,0,0,0.4)_70%,rgba(0,0,0,0.85)_100%]" />
          </div>
        );
      })}

      {/* Main Luxury Hero Content */}
      <div className="relative z-10 h-full max-w-5xl mx-auto px-6 pb-20 flex flex-col items-center justify-center text-center">
        {SLIDES.map((slide, idx) => {
          const isActive = idx === current;
          return (
            <div
              key={slide.id}
              className={`flex flex-col items-center max-w-3xl transition-all duration-700 ease-out ${
                isActive
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-6 absolute pointer-events-none"
              }`}
            >
              {/* Badge */}
              <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-black/60 backdrop-blur-md px-4 py-1.5 text-xs text-gold-light mb-6 shadow-lg shadow-black/30">
                <Sparkles className="h-3 w-3 text-gold animate-pulse" />
                <span className="tracking-[0.25em] uppercase font-medium">
                  {slide.badge}
                </span>
              </div>

              {/* Fragrance Name */}
              <h1 className="font-serif text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-light tracking-wide text-white drop-shadow-xl leading-[1.05]">
                {slide.name}
              </h1>

              {/* Subtitle / Olfactory Family */}
              <p className="mt-3 text-base sm:text-xl font-light tracking-wider text-gold-light drop-shadow-md">
                {slide.subtitle}
              </p>

              {/* Evocative Description */}
              <p className="mt-4 text-xs sm:text-sm md:text-base text-white/80 font-light leading-relaxed max-w-2xl drop-shadow-sm">
                {slide.description}
              </p>

              {/* Scent Notes Pill List */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-xs uppercase tracking-[0.2em] text-white/70">
                {slide.notes.map((note) => (
                  <span
                    key={note}
                    className="px-3 py-1 rounded-full border border-white/15 bg-black/40 backdrop-blur-xs"
                  >
                    {note}
                  </span>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="mt-8 flex items-center justify-center gap-4">
                <Link
                  href={slide.ctaLink}
                  className="group inline-flex items-center gap-2 px-8 py-3.5 bg-gold text-charcoal hover:bg-gold-light hover:text-black text-xs uppercase tracking-[0.25em] font-semibold transition-all duration-300 shadow-xl shadow-gold/20 hover:scale-105"
                >
                  <span>{slide.ctaText}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </Link>

                <Link
                  href="/shop"
                  className="inline-flex items-center px-6 py-3.5 border border-white/30 text-white hover:border-gold hover:text-gold bg-black/30 hover:bg-black/60 backdrop-blur-md text-xs uppercase tracking-[0.25em] font-medium transition-all duration-300"
                >
                  View All Scents
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modern Circular Frosted-Glass Navigation Arrows */}
      <button
        onClick={prevSlide}
        aria-label="Previous slide"
        className="group absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-13 sm:h-13 rounded-full flex items-center justify-center bg-black/40 hover:bg-black/80 text-white/80 hover:text-gold border border-white/20 hover:border-gold/60 backdrop-blur-md transition-all duration-300 shadow-lg"
      >
        <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6 transition-transform group-hover:-translate-x-0.5" />
      </button>

      <button
        onClick={nextSlide}
        aria-label="Next slide"
        className="group absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-13 sm:h-13 rounded-full flex items-center justify-center bg-black/40 hover:bg-black/80 text-white/80 hover:text-gold border border-white/20 hover:border-gold/60 backdrop-blur-md transition-all duration-300 shadow-lg"
      >
        <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6 transition-transform group-hover:translate-x-0.5" />
      </button>

      {/* Modern Floating Slide Controls Bar */}
      <div className="absolute bottom-6 sm:bottom-8 inset-x-0 z-20 flex items-center justify-center px-4">
        <div className="inline-flex items-center gap-1 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-black/60 border border-white/15 backdrop-blur-xl shadow-xl shadow-black/40">
          
          {/* Slide Numbers & Names Tabs */}
          {SLIDES.map((slide, idx) => {
            const isActive = idx === current;
            return (
              <button
                key={slide.id}
                onClick={() => goToSlide(idx)}
                aria-label={`Jump to ${slide.name}`}
                className={`relative px-3 py-1 rounded-full text-xs transition-all duration-300 flex items-center gap-2 overflow-hidden ${
                  isActive
                    ? "text-white font-medium bg-white/10"
                    : "text-white/50 hover:text-white/90 hover:bg-white/5"
                }`}
              >
                <span className="font-mono text-[10px] tracking-widest text-gold">
                  0{idx + 1}
                </span>
                <span className="hidden md:inline uppercase tracking-[0.18em] text-[10.5px]">
                  {slide.name}
                </span>

                {/* Animated active progress underline */}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 h-0.5 bg-gold rounded-full transition-all duration-75"
                    style={{ width: `${progress}%` }}
                  />
                )}
              </button>
            );
          })}

          <div className="w-px h-4 bg-white/20 mx-1 hidden sm:block" />

          {/* Autoplay Pause / Play Toggle */}
          <button
            onClick={() => setIsPaused((prev) => !prev)}
            aria-label={isPaused ? "Play slideshow" : "Pause slideshow"}
            title={isPaused ? "Play slideshow" : "Pause slideshow"}
            className="p-1.5 text-white/50 hover:text-gold transition-colors rounded-full"
          >
            {isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          </button>
        </div>
      </div>
    </section>
  );
}
