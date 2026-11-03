import Image from "next/image";
import Link from "next/link";
import { Sparkles, ArrowRight, ShieldCheck, Flame, Leaf, Clock } from "lucide-react";

export function BrandStory() {
  const stats = [
    { value: "35%", label: "Extrait Concentration", icon: Flame, desc: "Highest luxury grade" },
    { value: "14+ Hrs", label: "Enduring Projection", icon: Clock, desc: "Calibrated for South Asia" },
    { value: "100%", label: "Botanical Extracts", icon: Leaf, desc: "Pure aged Cambodian oud" },
    { value: "24-48h", label: "Nationwide Dispatch", icon: ShieldCheck, desc: "Insured express delivery" },
  ];

  return (
    <section className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="bg-[#faf8f5] dark:bg-[#111110] rounded-3xl p-6 sm:p-10 lg:p-16 border border-border/80 shadow-[0_20px_50px_rgba(0,0,0,0.04)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Editorial Studio Flacon & Glass Credential Card */}
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-4/5 w-full rounded-2xl overflow-hidden bg-[#eae5dc] dark:bg-[#1a1a19] shadow-2xl border border-white/40 dark:border-white/10">
              <Image
                src="https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=1200&q=80"
                alt="Artisanal perfume creation by Ameer Perfumes"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover transition-transform duration-700 hover:scale-105"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-black/10" />

              {/* Floating Frosted Glass Guarantee Card */}
              <div className="absolute bottom-5 left-5 right-5 bg-black/75 dark:bg-black/85 backdrop-blur-md p-5 rounded-xl border border-gold/30 text-white shadow-xl">
                <span className="text-[9px] uppercase tracking-[0.25em] text-gold font-bold block mb-1">
                  Atelier Maturation Standard
                </span>
                <p className="font-serif text-sm sm:text-base font-light italic text-white/95 leading-relaxed">
                  &ldquo;Every flacon is matured for ninety days to harmonize rare raw resins and botanical absolutes.&rdquo;
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Narrative & Luxury Metric Cards */}
          <div className="lg:col-span-7 flex flex-col justify-center text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/10 border border-gold/25 text-gold-dark dark:text-gold text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-medium mb-3 self-start">
              <Sparkles className="h-3 w-3 text-gold" />
              <span>The House Heritage</span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-light tracking-tight text-foreground leading-[1.12]">
              Formulated for <span className="italic font-normal text-gold-dark dark:text-gold">Sillage</span>, Revered for Heritage
            </h2>

            <p className="mt-2 text-xl font-serif italic text-gold-dark dark:text-gold font-normal">
              Where Eastern Tradition Meets Master Perfumery
            </p>

            <p className="mt-4 text-xs sm:text-sm text-muted font-light leading-relaxed">
              Founded on the belief that scent is the most intimate form of memory, Ameer Perfumes revives traditional Eastern perfumery with European precision. Each creation is blended with aged Cambodian oudh, wild Taif rose petals, and warm Madagascar vanilla.
            </p>

            <p className="mt-2 text-xs sm:text-sm text-muted font-light leading-relaxed">
              Standard commercial Eau de Toilettes vanish within hours in South Asian climates. Ameer formulations boast a generous 30% to 35% oil concentration (Extrait de Parfum), ensuring exceptional projection from dawn till midnight across Karachi, Lahore, and Islamabad.
            </p>

            {/* 4 Modern Metric Counter Cards */}
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {stats.map((s, i) => {
                const Icon = s.icon;
                return (
                  <div
                    key={i}
                    className="p-3.5 sm:p-4 rounded-xl bg-surface border border-border/80 shadow-xs hover:border-gold/50 transition-colors"
                  >
                    <Icon className="w-4 h-4 text-gold mb-2" />
                    <span className="font-serif text-xl sm:text-2xl font-bold text-foreground block">
                      {s.value}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-foreground/90 block mt-0.5">
                      {s.label}
                    </span>
                    <span className="text-[9px] text-muted block mt-0.5">
                      {s.desc}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/about"
                className="group inline-flex items-center gap-2 px-7 py-3.5 bg-[#141414] dark:bg-white text-white dark:text-black text-xs uppercase tracking-[0.2em] font-semibold rounded-full hover:bg-gold hover:text-black dark:hover:bg-gold transition-all duration-300 shadow-md"
              >
                <span>Discover The Heritage</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/shop"
                className="inline-flex items-center px-6 py-3.5 border border-border/80 dark:border-white/20 text-foreground text-xs uppercase tracking-[0.2em] font-semibold rounded-full hover:border-gold hover:text-gold transition-all duration-300"
              >
                Explore Formulations
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
