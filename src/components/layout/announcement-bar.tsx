import Link from "next/link";
import { Sparkles } from "lucide-react";

export function AnnouncementBar() {
  return (
    <div className="w-full bg-charcoal text-background px-4 py-2 text-[11px] font-light tracking-widest text-center border-b border-charcoal-light flex items-center justify-center gap-3">
      <Sparkles className="h-3 w-3 text-gold hidden sm:inline" />
      <span>
        Complimentary Express Nationwide Delivery on Orders Above{" "}
        <strong className="font-medium text-gold">Rs. 5,000</strong>
      </span>
      <span className="hidden md:inline text-gold">•</span>
      <span className="hidden md:inline">Cash on Delivery (COD) Across Pakistan</span>
      <Link
        href="/shop"
        className="hidden lg:inline underline underline-offset-4 hover:text-gold transition-colors ml-2"
      >
        Shop Collection
      </Link>
    </div>
  );
}
