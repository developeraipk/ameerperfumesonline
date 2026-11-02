import Image from "next/image";
import Link from "next/link";
import { Sparkles, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function BrandStory() {
  return (
    <section className="py-24 bg-surface-warm/40 border-y border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left: Editorial Image with Floating Luxury Badge */}
          <div className="relative aspect-4/5 w-full bg-surface-warm overflow-hidden border border-border">
            <Image
              src="https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=1200&q=80"
              alt="Artisanal perfume creation by Ameer Perfumes"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
            <div className="absolute bottom-6 left-6 right-6 bg-charcoal/90 backdrop-blur-md p-6 border border-gold/30 text-white">
              <span className="text-[10px] uppercase tracking-[0.25em] text-gold font-medium block mb-1">
                Artisanal Guarantee
              </span>
              <p className="font-serif text-lg font-light tracking-wide text-white">
                “Every flacon is matured for ninety days to harmonize rare raw resins and botanical absolutes.”
              </p>
            </div>
          </div>

          {/* Right: Heritage Content */}
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-gold-dark font-medium">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              <span>The House Philosophy</span>
            </div>

            <h2 className="font-serif text-3xl sm:text-5xl font-light tracking-tight text-foreground leading-[1.15]">
              Formulated for <span className="italic font-normal text-gold-dark">Sillage</span>, Revered for Heritage
            </h2>

            <p className="text-sm text-muted font-light leading-relaxed">
              Founded on the belief that scent is the most intimate form of memory, Ameer Perfumes revives traditional Eastern perfumery with European precision. Each creation is blended with aged Cambodian oudh, wild Taif rose petals, and warm Madagascar vanilla.
            </p>

            <p className="text-sm text-muted font-light leading-relaxed">
              Standard commercial fragrances evaporate quickly in South Asian climates. Ameer formulations boast a generous 30% to 35% oil concentration (Extrait de Parfum), ensuring exceptional projection from dawn till midnight across Karachi, Lahore, and Islamabad.
            </p>

            {/* Feature Bullets */}
            <div className="pt-2 space-y-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                <p className="text-xs text-foreground font-medium">
                  Pure Extrait Grade — No premature drying or synthetic solvent dilution.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                <p className="text-xs text-foreground font-medium">
                  Ethically Sourced Essences — Traceable agarwood, wild rose, and genuine ambergris.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                <p className="text-xs text-foreground font-medium">
                  Nationwide Luxury Delivery — Secure temperature-managed packing and Cash on Delivery.
                </p>
              </div>
            </div>

            <div className="pt-4">
              <Button asChild className="h-12 px-8">
                <Link href="/about">Discover The Full Heritage</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
