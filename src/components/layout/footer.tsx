import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, Mail, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="w-full bg-charcoal text-background border-t border-charcoal-light pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8 pb-12 border-b border-border/20">
          {/* Col 1: Brand Philosophy */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block group">
              <Image
                src="/images/logo.png"
                alt="Ameer Perfumes Official Logo"
                width={180}
                height={105}
                className="h-12 sm:h-14 w-auto object-contain brightness-110 drop-shadow-sm transition-transform group-hover:scale-105"
              />
            </Link>
            <p className="text-xs text-muted-light font-light leading-relaxed max-w-sm">
              Artisanal luxury perfumery rooted in timeless heritage. Handcrafted with aged agarwood, Damask rose, and golden amber, formulated for enduring sillage across Pakistan.
            </p>
            <div className="pt-2 text-xs text-muted-light space-y-1.5 font-light">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-gold shrink-0" />
                <span>Karachi • Lahore • Islamabad • Nationwide Courier</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-gold shrink-0" />
                <span>+92 300 1234567 (Concierge WhatsApp)</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-gold shrink-0" />
                <span>concierge@ameerperfumes.pk</span>
              </div>
            </div>
          </div>

          {/* Col 2: Olfactory Collections */}
          <div className="space-y-3">
            <h4 className="text-xs uppercase tracking-[0.2em] font-medium text-gold">
              Collections
            </h4>
            <ul className="space-y-2 text-xs font-light text-muted-light">
              <li>
                <Link href="/shop" className="hover:text-gold transition-colors">
                  All Perfumes
                </Link>
              </li>
              <li>
                <Link href="/shop?category=oriental-oud" className="hover:text-gold transition-colors">
                  Oriental & Oud
                </Link>
              </li>
              <li>
                <Link href="/shop?category=woody-amber" className="hover:text-gold transition-colors">
                  Woody & Amber
                </Link>
              </li>
              <li>
                <Link href="/shop?category=floral-rose" className="hover:text-gold transition-colors">
                  Floral & Rose
                </Link>
              </li>
              <li>
                <Link href="/shop?category=attar-pure-oils" className="hover:text-gold transition-colors">
                  Attar & Pure Oils
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Client Care */}
          <div className="space-y-3">
            <h4 className="text-xs uppercase tracking-[0.2em] font-medium text-gold">
              Client Care
            </h4>
            <ul className="space-y-2 text-xs font-light text-muted-light">
              <li>
                <Link href="/track-order" className="hover:text-gold transition-colors">
                  Track Your Shipment
                </Link>
              </li>
              <li>
                <Link href="/shipping-and-returns" className="hover:text-gold transition-colors">
                  Shipping & COD Policy
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-gold transition-colors">
                  Fragrance Consultation
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-gold transition-colors">
                  Customer Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: House Policies */}
          <div className="space-y-3">
            <h4 className="text-xs uppercase tracking-[0.2em] font-medium text-gold">
              The House
            </h4>
            <ul className="space-y-2 text-xs font-light text-muted-light">
              <li>
                <Link href="/about" className="hover:text-gold transition-colors">
                  About Ameer
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-gold transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-gold transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li className="pt-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-charcoal-light text-[10px] text-gold-light border border-gold/30">
                  <ShieldCheck className="h-3 w-3 text-gold" />
                  <span>100% Original Extrait Grade</span>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between text-xs text-muted-light gap-4">
          <p>© {new Date().getFullYear()} Ameer Perfumes Pakistan. Crafted with distinction.</p>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-muted-light">
            <span className="text-gold font-medium">Payment Records Accepted:</span>
            <span className="border border-border/20 px-2 py-0.5 rounded-sm">Cash on Delivery (COD)</span>
            <span className="border border-border/20 px-2 py-0.5 rounded-sm">Bank Transfer</span>
            <span className="border border-border/20 px-2 py-0.5 rounded-sm">JazzCash</span>
            <span className="border border-border/20 px-2 py-0.5 rounded-sm">Easypaisa</span>
          </div>

          <div className="text-[11px] uppercase tracking-widest text-gold">
            PKR (Rs.)
          </div>
        </div>
      </div>
    </footer>
  );
}
