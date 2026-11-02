export const metadata = {
  title: "Terms of Service | Ameer Perfumes",
};

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 space-y-8">
      <div className="text-center max-w-xl mx-auto">
        <span className="text-[10px] uppercase tracking-[0.3em] text-gold-dark font-medium block mb-2">
          Legal & Conditions
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-light text-foreground">
          Terms of Service
        </h1>
      </div>

      <div className="space-y-6 text-xs sm:text-sm text-muted font-light leading-relaxed bg-surface p-8 sm:p-12 border border-border">
        <h2 className="font-serif text-lg text-foreground font-normal">1. Acceptance of Terms</h2>
        <p>
          By accessing or placing an order through Ameer Perfumes (ameerperfumes.pk), you agree to be bound by these Terms of Service and applicable laws governing e-commerce transactions in Pakistan.
        </p>

        <h2 className="font-serif text-lg text-foreground font-normal pt-4">2. Pricing & Currency</h2>
        <p>
          All product listings, promotional discounts, and shipping charges are quoted in Pakistani Rupees (PKR / Rs.). Prices are subject to revision without prior notice, but finalized orders are fulfilled at the confirmed checkout rate.
        </p>

        <h2 className="font-serif text-lg text-foreground font-normal pt-4">3. Olfactory Notes & Perception</h2>
        <p>
          Fragrance perception varies based on skin chemistry, ambient temperature, and humidity. Notes and ingredient pyramids are provided for artistic guidance.
        </p>
      </div>
    </div>
  );
}
