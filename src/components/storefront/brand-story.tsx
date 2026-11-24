import Link from "next/link";
import { Droplets, Clock, Leaf, ShieldCheck, ArrowRight, MessageCircle } from "lucide-react";

interface AtelierPillar {
  number: string;
  badge: string;
  title: string;
  description: string;
  icon: typeof Droplets;
}

const PILLARS: AtelierPillar[] = [
  {
    number: "01",
    badge: "35% Oil Strength",
    title: "Pure Extrait Concentration",
    description:
      "Formulated at maximum oil saturation to deliver 16+ hours of enduring sillage, calibrated specifically for South Asian climates.",
    icon: Droplets,
  },
  {
    number: "02",
    badge: "90-Day Maceration",
    title: "Cellar Vault Maturation",
    description:
      "Every batch rests unhurried in temperature-controlled vaults to harmonize raw resins, ambergris, and floral absolutes.",
    icon: Clock,
  },
  {
    number: "03",
    badge: "Zero Synthetic Fillers",
    title: "Artisanal Raw Distillates",
    description:
      "Ethically sourced Cambodian agarwood, Taif mountain rose petals, and Madagascar vanilla steeped in pure artisanal bases.",
    icon: Leaf,
  },
  {
    number: "04",
    badge: "Complimentary 2ml Vial",
    title: "Risk-Free Trial Guarantee",
    description:
      "Every full-size flacon includes a 2ml matching sample vial to test on skin before opening the sealed master box.",
    icon: ShieldCheck,
  },
];

export function BrandStory() {
  return (
    <section className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-border/60">
      {/* 1. Professional Minimalist Header */}
      <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
        <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.24em] font-semibold text-gold-dark dark:text-gold block mb-2.5">
          Atelier Excellence
        </span>
        <h2 className="font-cinzel text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-foreground">
          The House Standards
        </h2>
        <p className="mt-2.5 text-sm sm:text-base font-serif italic text-gold-dark dark:text-gold font-normal">
          Crafted with Uncompromising Oil Purity and Classical Cellar Maturation
        </p>
      </div>

      {/* 2. Four Clean Luxury Pillar Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.number}
              className="group relative p-6 sm:p-7 rounded-2xl bg-surface/90 dark:bg-surface/50 backdrop-blur-xs border border-border/80 dark:border-white/10 hover:border-gold/60 dark:hover:border-gold/50 transition-all duration-300 shadow-xs flex flex-col justify-between"
            >
              <div>
                {/* Top Row: Index Number and Icon */}
                <div className="flex items-center justify-between mb-5">
                  <span className="font-cinzel text-xl sm:text-2xl font-semibold text-gold-dark/60 dark:text-gold/60 group-hover:text-gold transition-colors">
                    {pillar.number}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-gold/10 border border-gold/25 flex items-center justify-center text-gold-dark dark:text-gold group-hover:bg-gold group-hover:text-charcoal transition-all duration-300">
                    <Icon className="w-5 h-5" />
                  </div>
                </div>

                {/* Badge */}
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[9px] uppercase tracking-wider font-semibold bg-surface-warm/80 dark:bg-charcoal/80 text-foreground/85 border border-border/70 dark:border-white/10 mb-2.5">
                  {pillar.badge}
                </span>

                {/* Title */}
                <h3 className="font-cinzel text-base sm:text-lg font-semibold text-foreground group-hover:text-gold-dark dark:group-hover:text-gold transition-colors leading-snug">
                  {pillar.title}
                </h3>

                {/* Description */}
                <p className="mt-2 text-xs text-muted leading-relaxed font-light">
                  {pillar.description}
                </p>
              </div>

              {/* Bottom Subtle Accent Line */}
              <div className="mt-6 pt-4 border-t border-border/50 group-hover:border-gold/30 transition-colors" />
            </div>
          );
        })}
      </div>

      {/* 3. Professional Trust & Concierge Fulfillment Bar */}
      <div className="mt-8 sm:mt-10 rounded-2xl bg-surface/80 dark:bg-surface/40 border border-border/70 dark:border-white/10 p-5 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-5 text-center md:text-left">
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
          <div className="w-12 h-12 rounded-full bg-gold/15 border border-gold/30 flex items-center justify-center text-gold shrink-0">
            <ShieldCheck className="w-6 h-6 text-gold" />
          </div>
          <div>
            <h4 className="font-cinzel text-sm sm:text-base font-semibold text-foreground">
              Complimentary Nationwide Express & Cash on Delivery
            </h4>
            <p className="text-xs text-muted font-light mt-0.5">
              Insured 24–48 hour dispatch across Karachi, Lahore, Islamabad, and nationwide.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 shrink-0 flex-wrap justify-center">
          <a
            href="https://wa.me/923100988522"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-border/80 hover:border-gold bg-surface text-xs uppercase tracking-[0.16em] font-semibold text-foreground hover:text-gold transition-all duration-300 shadow-none"
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Fragrance Concierge</span>
          </a>

          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal text-xs uppercase tracking-[0.16em] font-semibold transition-all duration-300 shadow-none"
          >
            <span>Explore All Perfumes</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
