import Image from "next/image";
import Link from "next/link";
import { Sparkles, ArrowRight, Award } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "The House Heritage | Ameer Perfumes",
  description: "Discover the artisanal philosophy, rare raw materials, and royal heritage of Ameer Perfumes Pakistan.",
};

export default function AboutPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 space-y-24">
      {/* Editorial Hero */}
      <section className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-gold-dark font-medium">
          <Sparkles className="h-3.5 w-3.5 text-gold" />
          <span>The Artisanal House</span>
        </div>
        <h1 className="font-serif text-4xl sm:text-6xl font-light text-foreground tracking-tight leading-[1.15]">
          A Legacy of Pure Olfactory Distinction
        </h1>
        <p className="text-sm sm:text-base text-muted font-light leading-relaxed pt-2">
          Ameer Perfumes was founded with an uncompromising ambition: to craft international-standard luxury fragrances in Pakistan using time-honored artisanal traditions and authentic raw botanical absolutes.
        </p>
      </section>

      {/* Two Column Visual Narrative */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <div className="relative aspect-4/5 w-full bg-surface-warm border border-border overflow-hidden">
          <Image
            src="https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=80"
            alt="Ameer Perfumes Artisanal Formulation"
            fill
            className="object-cover"
          />
        </div>

        <div className="space-y-6">
          <span className="text-[10px] uppercase tracking-[0.25em] text-gold-dark font-medium block">
            The Philosophy
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-light text-foreground leading-snug">
            Extrait de Parfum Formulations for Exceptional Sillage
          </h2>
          <p className="text-sm text-muted font-light leading-relaxed">
            In South Asian climates, light Eau de Toilettes vanish within hours. At Ameer Perfumes, we formulate our perfumes at an exacting 30% to 35% aromatic concentration, placing them among the rarest Extrait de Parfum class globally.
          </p>
          <p className="text-sm text-muted font-light leading-relaxed">
            We partner with generational harvesters for wild Cambodian and Hindi agarwood, hand-picked Taif damascena roses, and aged Madagascan vanilla pods. Every formulation matures for a minimum of twelve weeks in dark temperature-controlled cellars before bottling.
          </p>

          <div className="pt-4 grid grid-cols-2 gap-6 border-t border-border">
            <div>
              <h4 className="font-serif text-2xl font-light text-foreground">35%</h4>
              <p className="text-xs text-muted mt-1 uppercase tracking-wider">Oil Concentration</p>
            </div>
            <div>
              <h4 className="font-serif text-2xl font-light text-foreground">90 Days</h4>
              <p className="text-xs text-muted mt-1 uppercase tracking-wider">Maceration Period</p>
            </div>
          </div>
        </div>
      </section>

      {/* Commitments Banner */}
      <section className="bg-surface border border-border p-8 sm:p-14 text-center max-w-4xl mx-auto space-y-6">
        <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-gold-dark font-medium">
          <Award className="h-4 w-4 text-gold" />
          <span>Our Unyielding Standard</span>
        </div>
        <h2 className="font-serif text-3xl font-light text-foreground">
          Uncompromised Artisanal Integrity
        </h2>
        <p className="text-sm text-muted font-light leading-relaxed max-w-2xl mx-auto">
          We never use synthetic dye fillers or cheap denatured diluents. Every bottle leaving our house is individually inspected, serial-numbered, and shipped with care across Pakistan. Patrons are warmly invited to visit our flagship boutique on Kohat Road, Near Sports Complex, Bannu for private olfactory consultations.
        </p>
        <div className="pt-4 flex justify-center">
          <Button asChild className="h-12 px-8">
            <Link href="/shop" className="flex items-center gap-2">
              <span>Explore The Collection</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
