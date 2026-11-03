import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, Mail, ShieldCheck, ExternalLink } from "lucide-react";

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
            <div className="pt-2 text-xs text-muted-light space-y-2 font-light">
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                <div>
                  <span className="font-medium text-white block">Ameer Perfumes Flagship Boutique</span>
                  <span>Kohat Road, Near Sports Complex, Bannu, Khyber Pakhtunkhwa</span>
                </div>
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

        {/* Flagship Boutique Visual Map Card */}
        <div className="my-10 p-6 sm:p-8 rounded-3xl bg-white/5 border border-gold/30 backdrop-blur-md">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Info Column */}
            <div className="lg:col-span-5 space-y-3 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/30 text-gold text-[10px] uppercase tracking-[0.25em] font-semibold">
                <MapPin className="w-3 h-3 text-gold" />
                <span>Flagship Boutique & Atelier</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-light text-white tracking-wide">
                Ameer Perfumes Bannu
              </h3>
              <p className="text-xs text-muted-light font-light leading-relaxed">
                Experience our full collection of Extrait de Parfum flacons and pure concentrated perfume oils in person. Complimentary olfactory consultations available.
              </p>
              <div className="pt-1 text-xs space-y-1">
                <p className="font-medium text-gold">Kohat Road, Near Sports Complex, Bannu</p>
                <p className="text-[11px] text-muted-light">Khyber Pakhtunkhwa, Pakistan • Mon–Sat: 10:00 AM – 10:00 PM PKT</p>
              </div>
              <div className="pt-2">
                <a
                  href="https://www.google.com/maps/search/?api=1&query=Kohat+Road+Near+Sports+Complex+Bannu"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gold hover:bg-gold-light text-charcoal font-semibold text-xs uppercase tracking-wider transition-all duration-300 shadow-md"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Visual Interactive Map Column */}
            <div className="lg:col-span-7">
              <div className="relative aspect-16/9 sm:aspect-21/9 w-full rounded-2xl overflow-hidden border border-gold/25 shadow-2xl">
                <iframe
                  title="Ameer Perfumes Flagship Boutique Location Map"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=70.58,32.97,70.63,33.01&layer=mapnik&marker=32.9861,70.6042"
                  className="w-full h-full border-0 filter contrast-[1.05]"
                  loading="lazy"
                />
              </div>
            </div>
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
