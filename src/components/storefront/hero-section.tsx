import Link from "next/link";
import Image from "next/image";
import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="relative w-full min-h-[85vh] flex items-center justify-center bg-charcoal text-white overflow-hidden">
      {/* Background Editorial Image with Dimming Overlay */}
      <div className="absolute inset-0 z-0">
        <Image
          src="https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=2000&q=85"
          alt="Luxury Perfume Flacon by Ameer Perfumes"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-45 scale-105 transition-transform duration-1000"
        />
        <div className="absolute inset-0 bg-linear-to-t from-charcoal via-charcoal/40 to-charcoal/80" />
      </div>

      {/* Hero Content */}
      <div className="relative z-10 max-w-4xl mx-auto px-6 py-20 text-center flex flex-col items-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-charcoal/80 backdrop-blur-md px-4 py-1.5 text-xs text-gold-light mb-8">
          <Sparkles className="h-3.5 w-3.5 text-gold" />
          <span className="tracking-[0.25em] uppercase font-medium">
            Artisanal Fragrance House • Pakistan
          </span>
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-serif font-light tracking-tight text-white leading-[1.1] max-w-3xl">
          A Symphony of <span className="italic text-gold font-normal">Timeless</span> Olfaction
        </h1>

        <p className="mt-6 text-sm sm:text-base md:text-lg text-muted-light font-light leading-relaxed max-w-2xl">
          Distilled for the discerning connoisseur. Sourced from aged Cambodian agarwood groves, Taif rose valleys, and warm amber reserves, formulating extraordinary longevity for South Asian climates.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
          <Button
            asChild
            size="lg"
            className="w-full sm:w-auto bg-gold text-charcoal hover:bg-gold-light hover:text-black font-semibold h-13 px-9 text-xs tracking-[0.25em]"
          >
            <Link href="/shop" className="flex items-center gap-2">
              <span>Explore Creations</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>

          <Button
            asChild
            variant="outline"
            size="lg"
            className="w-full sm:w-auto border-white/30 text-white hover:border-gold hover:text-gold bg-transparent h-13 px-9 text-xs tracking-[0.25em]"
          >
            <Link href="/about">The House Heritage</Link>
          </Button>
        </div>

        {/* Cities Badges */}
        <div className="mt-16 pt-8 border-t border-white/10 flex items-center justify-center gap-4 sm:gap-8 text-[11px] uppercase tracking-[0.3em] text-muted-light">
          <span>Karachi</span>
          <span className="text-gold">•</span>
          <span>Lahore</span>
          <span className="text-gold">•</span>
          <span>Islamabad</span>
          <span className="text-gold">•</span>
          <span>Nationwide Courier</span>
        </div>
      </div>
    </section>
  );
}
