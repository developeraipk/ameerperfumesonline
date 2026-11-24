import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "About Us | Ameer Perfumes — Founded by Zahid Ameer",
  description:
    "Learn about Zahid Ameer, Founder & CEO of Ameer Perfumes, crafting exceptional luxury Extrait de Parfum and artisanal fragrances in Pakistan.",
};

export default function AboutPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-16 sm:space-y-24">
      {/* 1. SIMPLE, ELEGANT HEADER */}
      <section className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-gold/40 bg-gold/10 text-gold-dark dark:text-gold text-xs uppercase tracking-[0.25em] font-semibold">
          <span className="h-1.5 w-1.5 rounded-full bg-gold shrink-0" />
          <span>About Ameer Perfumes</span>
        </div>
        <h1 className="font-cinzel text-3xl sm:text-5xl font-light text-foreground tracking-wide">
          The Story of Our House
        </h1>
        <p className="text-xs sm:text-sm text-muted font-light leading-relaxed">
          Crafting exceptional luxury fragrances in Pakistan with authentic ingredients, unmatched longevity, and true artisanal passion.
        </p>
      </section>

      {/* 2. THE FOUNDER & CEO — ZAHID AMEER */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Founder Image */}
        <div className="lg:col-span-5">
          <div className="relative aspect-4/5 w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-border shadow-lg bg-surface">
            <Image
              src="/images/zahid-ameer.webp"
              alt="Zahid Ameer — Founder and CEO of Ameer Perfumes"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-5 text-white">
              <span className="text-[10px] uppercase tracking-[0.25em] text-gold font-semibold block">
                Founder & CEO
              </span>
              <h2 className="font-cinzel text-xl sm:text-2xl font-light text-white">
                Zahid Ameer
              </h2>
              <p className="text-xs text-zinc-300 font-light mt-0.5">
                Ameer Perfumes
              </p>
            </div>
          </div>
        </div>

        {/* Founder Story Text */}
        <div className="lg:col-span-7 space-y-5">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-gold-dark dark:text-gold font-semibold block mb-1">
              Leadership & Vision
            </span>
            <h3 className="font-cinzel text-2xl sm:text-3xl font-light text-foreground leading-snug">
              Meet Zahid Ameer
            </h3>
          </div>

          <p className="text-xs sm:text-sm text-muted font-light leading-relaxed">
            <strong className="text-foreground font-medium">Zahid Ameer</strong> is the visionary Founder and Chief Executive Officer behind <strong className="text-foreground font-medium">Ameer Perfumes</strong>. Driven by an enduring appreciation for fine oriental perfumery, he established Ameer Perfumes with a single guiding mission: to bring world-class, high-concentration luxury fragrances to discerning patrons across Pakistan.
          </p>

          <p className="text-xs sm:text-sm text-muted font-light leading-relaxed">
            Recognizing that common commercial sprays quickly lose their strength in warm climates, Zahid Ameer insisted on formulating every perfume at an uncompromising 30% to 35% oil concentration. Under his personal leadership, each formulation is curated with premium agarwood (oud), rare amber, and delicate florals, ensuring every bottle delivers remarkable projection and all-day sillage.
          </p>

          {/* Founder Quote */}
          <div className="p-4 sm:p-5 rounded-2xl bg-surface border-l-2 border-gold space-y-2">
            <p className="text-xs sm:text-sm italic text-foreground font-serif leading-relaxed">
              &ldquo;A fragrance is never just a scent—it is your silent introduction and lasting impression. At Ameer Perfumes, we craft perfumes that inspire confidence, prestige, and royalty.&rdquo;
            </p>
            <p className="text-xs font-semibold text-gold font-cinzel">
              — Zahid Ameer, Founder & CEO
            </p>
          </div>
        </div>
      </section>

      {/* 3. CLEAN CALL TO ACTION */}
      <section className="text-center rounded-3xl border border-border bg-surface p-8 sm:p-12 space-y-5">
        <h3 className="font-cinzel text-2xl sm:text-3xl font-light text-foreground">
          Discover The Ameer Collection
        </h3>
        <p className="text-xs sm:text-sm text-muted font-light max-w-xl mx-auto leading-relaxed">
          Explore our signature formulations online with fast, insured delivery across Pakistan, or connect with Zahid Ameer and our fragrance concierge.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button asChild className="w-full sm:w-auto h-11 px-7 rounded-full text-xs uppercase tracking-wider font-semibold bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal">
            <Link href="/shop" className="flex items-center justify-center gap-2">
              <span>Shop All Perfumes</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>

          <Button asChild variant="outline" className="w-full sm:w-auto h-11 px-7 rounded-full text-xs uppercase tracking-wider font-semibold border-border hover:border-gold">
            <Link href="/contact" className="flex items-center justify-center gap-2">
              <span>Contact Store</span>
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}