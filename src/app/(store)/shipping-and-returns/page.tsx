import { Truck, RefreshCw, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Shipping & Return Policy | Ameer Perfumes",
  description: "Nationwide express delivery and return policies across Pakistan.",
};

export default function ShippingAndReturnsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 space-y-12">
      <div className="text-center max-w-xl mx-auto">
        <span className="text-[10px] uppercase tracking-[0.3em] text-gold-dark font-medium block mb-2">
          Client Services
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-light text-foreground">
          Shipping & Return Policies
        </h1>
      </div>

      <div className="space-y-10 text-xs sm:text-sm text-muted font-light leading-relaxed">
        {/* Shipping Section */}
        <section className="space-y-4 p-8 bg-surface border border-border">
          <div className="flex items-center gap-3 text-foreground font-medium">
            <Truck className="h-5 w-5 text-gold" />
            <h2 className="font-serif text-xl font-light">Nationwide Express Delivery</h2>
          </div>
          <p>
            Ameer Perfumes dispatches all orders from our flagship boutique and atelier on Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan, supported by climate-regulated fulfillment hubs across Pakistan. Every package is sealed in tamper-evident cushioning to protect precious glass flacons.
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Karachi Metropolitan:</strong> Express courier delivery within 24 to 48 hours (Flat Rs. 150).
            </li>
            <li>
              <strong>Punjab & Major Metropolitan Centers:</strong> (Lahore, Islamabad, Rawalpindi, Faisalabad, Multan): 2 to 3 business days (Flat Rs. 250).
            </li>
            <li>
              <strong>Rest of Pakistan:</strong> (Peshawar, Quetta, Abbottabad, Sukkur, Gilgit, Bannu, etc.): 3 to 5 business days (Flat Rs. 350).
            </li>
            <li className="text-gold font-medium">
              Complimentary nationwide delivery is automatically applied during active promotional campaigns or qualifying order thresholds.
            </li>
          </ul>
        </section>

        {/* COD Section */}
        <section className="space-y-4 p-8 bg-surface border border-border">
          <div className="flex items-center gap-3 text-foreground font-medium">
            <ShieldCheck className="h-5 w-5 text-gold" />
            <h2 className="font-serif text-xl font-light">Cash on Delivery (COD)</h2>
          </div>
          <p>
            We proudly offer Cash on Delivery across all serviceable zip codes and cities in Pakistan. Please ensure the exact cash amount is ready for the courier representative at the time of delivery.
          </p>
        </section>

        {/* Returns & Exchange */}
        <section className="space-y-4 p-8 bg-surface border border-border">
          <div className="flex items-center gap-3 text-foreground font-medium">
            <RefreshCw className="h-5 w-5 text-gold" />
            <h2 className="font-serif text-xl font-light">Returns & Artisanal Guarantee</h2>
          </div>
          <p>
            Due to strict hygiene, cosmetic purity, and temperature standards, opened perfume bottles cannot be returned for a cash refund. However:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Transit Damage or Flacon Defects:</strong> If a bottle arrives damaged or with an atomiser fault, report it to our concierge (+92 310 0988522) within 48 hours for an immediate complimentary replacement.
            </li>
            <li>
              <strong>Unopened Luxury Packaging:</strong> Fragrances retaining their original unbroken factory shrinkwrap and security seal may be returned within 7 days for store credit or exchange.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
