import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center px-4 py-16 text-center font-sans bg-background text-foreground">
      <div className="w-full max-w-md space-y-6">
        <Link href="/" className="inline-block group mb-2">
          <Image
            src="/images/logo.png"
            alt="Ameer Perfumes Official Logo"
            width={180}
            height={100}
            priority
            className="h-14 w-auto mx-auto object-contain transition-transform group-hover:scale-105"
          />
        </Link>

        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold">
            Error 404
          </span>
          <h1 className="font-cinzel text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Creation Not Found
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground font-light max-w-sm mx-auto leading-relaxed">
            The olfactory formulation, article, or boutique destination you are searching for does not exist or has been relocated.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/shop"
            className="w-full sm:w-auto px-6 py-3 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal text-xs font-bold uppercase tracking-wider transition hover:opacity-95 shadow-xs inline-flex items-center justify-center gap-2"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Explore Fragrances</span>
          </Link>
          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-3 rounded-full border border-border text-foreground hover:bg-surface text-xs font-semibold tracking-wider transition inline-flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Boutique</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
