import { Sparkles, ShieldCheck, Truck, Clock } from "lucide-react";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-between bg-background text-foreground px-6 py-12 md:py-20">
      {/* Top Brand Bar */}
      <header className="w-full max-w-5xl flex items-center justify-between border-b border-border pb-6">
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-[0.3em] text-gold font-medium">
            Artisanal Fragrance House
          </span>
          <h1 className="text-2xl md:text-3xl font-serif tracking-wider font-light text-foreground">
            AMEER PERFUMES
          </h1>
        </div>
        <div className="hidden sm:flex items-center gap-3 text-xs tracking-wider text-muted uppercase">
          <span>Karachi</span>
          <span>•</span>
          <span>Lahore</span>
          <span>•</span>
          <span>Islamabad</span>
        </div>
      </header>

      {/* Main Hero Showcase */}
      <main className="w-full max-w-4xl flex flex-col items-center text-center my-auto py-12">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-surface-warm/60 px-4 py-1.5 text-xs text-gold-dark mb-6">
          <Sparkles className="h-3.5 w-3.5 text-gold" />
          <span className="tracking-widest uppercase font-medium">
            Next-Generation Luxury E-Commerce Platform
          </span>
        </div>

        <h2 className="text-4xl sm:text-5xl md:text-6xl font-serif font-light tracking-tight text-foreground max-w-2xl leading-[1.15]">
          A Symphony of <span className="italic font-normal text-gold-dark">Timeless</span> Scent
        </h2>

        <p className="mt-6 max-w-xl text-base md:text-lg text-muted font-light leading-relaxed">
          Crafted for connoisseurs of distinction across Pakistan. Every formulation captures heritage, rare botanical essences, and pure olfactory devotion.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <div className="rounded-none border border-foreground/80 bg-foreground px-8 py-3.5 text-xs uppercase tracking-[0.25em] text-background transition-all hover:bg-gold-dark hover:border-gold-dark cursor-pointer">
            Explore Collection
          </div>
          <div className="rounded-none border border-border bg-surface px-8 py-3.5 text-xs uppercase tracking-[0.25em] text-foreground transition-all hover:border-gold cursor-pointer">
            The House Story
          </div>
        </div>

        {/* Brand Commitments */}
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8 w-full border-t border-border/80 pt-10 text-left">
          <div className="flex items-start gap-4 p-4 rounded-sm bg-surface/50 border border-border/50">
            <Truck className="h-5 w-5 text-gold shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium tracking-wide">Nationwide Delivery</h3>
              <p className="text-xs text-muted mt-1 leading-normal">
                Cash on Delivery (COD) & express courier throughout all cities in Pakistan.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-4 rounded-sm bg-surface/50 border border-border/50">
            <ShieldCheck className="h-5 w-5 text-gold shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium tracking-wide">100% Authentic Scents</h3>
              <p className="text-xs text-muted mt-1 leading-normal">
                Original high-concentration Extrait de Parfum and Eau de Parfum grades.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-4 rounded-sm bg-surface/50 border border-border/50">
            <Clock className="h-5 w-5 text-gold shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium tracking-wide">Precision Longevity</h3>
              <p className="text-xs text-muted mt-1 leading-normal">
                Formulated for projection and enduring sillage in South Asian climates.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-5xl border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-muted">
        <p>© {new Date().getFullYear()} Ameer Perfumes. All rights reserved.</p>
        <p className="mt-2 sm:mt-0 tracking-widest uppercase text-[11px] text-gold-dark">
          Primary Currency: PKR (Rs.)
        </p>
      </footer>
    </div>
  );
}
