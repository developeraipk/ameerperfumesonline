"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Sparkles, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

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
      toast.success("Welcome to the Ameer Perfumes VIP Circle. Exclusive releases will arrive in your inbox.");
      setEmail("");
      setLoading(false);
    }, 600);
  };

  return (
    <section className="bg-charcoal text-white py-20 px-4 sm:px-6 lg:px-8 border-t border-charcoal-light">
      <div className="max-w-2xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-gold font-medium mb-3">
          <Sparkles className="h-3.5 w-3.5" />
          <span>The Private Salon</span>
        </div>

        <h2 className="font-serif text-3xl sm:text-4xl font-light tracking-wide text-white">
          Enter The Connoisseurs Circle
        </h2>

        <p className="mt-3 text-xs sm:text-sm text-muted-light font-light leading-relaxed">
          Be the first to access private reserve batches, rare harvest extractions, and secret VIP festive previews across Pakistan.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
          <div className="relative flex-1">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="w-full bg-charcoal-light border border-border/30 px-10 py-3 text-sm text-white placeholder:text-muted/60 focus:border-gold focus:outline-none transition-colors"
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="bg-gold text-charcoal hover:bg-gold-light hover:text-black font-semibold text-xs tracking-[0.2em] h-12 px-7"
          >
            {loading ? "Joining..." : "Subscribe"}
          </Button>
        </form>

        <p className="mt-4 text-[10px] text-muted-light tracking-wider uppercase">
          Respect for privacy. You may withdraw at any moment.
        </p>
      </div>
    </section>
  );
}
