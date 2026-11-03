"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Sparkles, Mail, Check, ArrowRight } from "lucide-react";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      toast.error("Please provide a valid email address.");
      return;
    }

    setLoading(true);
    setTimeout(() => {
      toast.success(
        "Welcome to the Ameer Perfumes VIP Circle. Exclusive releases will arrive in your inbox."
      );
      setEmail("");
      setLoading(false);
    }, 600);
  };

  const benefits = [
    "Rs. 1,000 Welcome Voucher on your first Extrait",
    "Private Invitations to Limited Harvest Reserves",
    "Complimentary Discovery Samples with Every Dispatch",
  ];

  return (
    <section className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="relative overflow-hidden rounded-3xl bg-[#141413] text-white p-8 sm:p-12 md:p-16 border border-gold/30 shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
        {/* Ambient Decorative Glows */}
        <div className="absolute -top-32 -right-32 w-80 h-80 rounded-full bg-gold/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-gold/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto text-center">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gold/15 border border-gold/40 text-gold text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-medium mb-3">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <span>The Private Salon</span>
          </div>

          {/* Heading */}
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-light tracking-tight text-white leading-tight">
            Enter The Connoisseurs Circle
          </h2>

          <p className="mt-2 text-xl font-serif italic text-gold font-normal">
            Bespoke Perfumery Privileges Across Pakistan
          </p>

          <p className="mt-4 text-xs sm:text-sm text-white/75 font-light leading-relaxed max-w-lg mx-auto">
            Be the first to access private reserve batches, rare harvest extractions, and secret VIP previews before public release.
          </p>

          {/* VIP Benefits Checklist */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 text-xs text-white/90">
            {benefits.map((b, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-gold/25 border border-gold/50 flex items-center justify-center text-gold shrink-0">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </div>
                <span className="font-light text-[11px] sm:text-xs">{b}</span>
              </div>
            ))}
          </div>

          {/* Modern Integrated Pill Subscribe Form */}
          <form
            onSubmit={handleSubmit}
            className="mt-9 flex flex-col sm:flex-row items-center gap-2 max-w-md mx-auto bg-white/10 dark:bg-black/40 backdrop-blur-md p-1.5 rounded-2xl sm:rounded-full border border-white/20 focus-within:border-gold transition-colors"
          >
            <div className="relative flex-1 w-full flex items-center pl-4 pr-2">
              <Mail className="h-4 w-4 text-gold/80 shrink-0" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your VIP email address"
                className="w-full bg-transparent px-3 py-3 text-xs sm:text-sm text-white placeholder:text-white/50 focus:outline-hidden"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-7 py-3 rounded-xl sm:rounded-full bg-gold hover:bg-gold-light text-charcoal font-semibold text-xs uppercase tracking-[0.18em] transition-all duration-300 shadow-md hover:shadow-gold/20 flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <span>{loading ? "Joining..." : "Join Circle"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <p className="mt-4 text-[10px] text-white/50 tracking-wider uppercase font-light">
            Guaranteed privacy. Unsubscribe at any time with one click.
          </p>
        </div>
      </div>
    </section>
  );
}
