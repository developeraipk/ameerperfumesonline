"use client";

import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { RotateCcw, ArrowLeft, AlertCircle } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Storefront runtime error:", error);
  }, [error]);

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
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-400 text-[10px] font-bold uppercase tracking-wider">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Unexpected Disruption</span>
          </div>
          <h1 className="font-cinzel text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Something Went Wrong
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground font-light max-w-sm mx-auto leading-relaxed">
            We encountered a momentary technical interruption while loading this boutique experience. Please retry or return to our fragrance showcase.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => reset()}
            className="w-full sm:w-auto px-6 py-3 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal text-xs font-bold uppercase tracking-wider transition hover:opacity-95 shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
          <Link
            href="/shop"
            className="w-full sm:w-auto px-6 py-3 rounded-full border border-border text-foreground hover:bg-surface text-xs font-semibold tracking-wider transition inline-flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Shop</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
