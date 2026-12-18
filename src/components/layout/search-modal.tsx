"use client";

import { useState, useEffect, useRef, useTransition, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { formatPKR } from "@/lib/format";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";

interface SearchResult {
  id: string;
  name: string;
  slug: string;
  brand: string;
  image: string;
  price: number;
  sizes: string[];
}

const POPULAR_SEARCHES = [
  "Oud Royale",
  "Imperial Rose",
  "Velvet Amber",
  "Musk Al Ameer",
  "Extrait",
  "Pure Attar",
];

export function SearchModal() {
  const router = useRouter();
  const { isSearchOpen, setSearchOpen } = useUiStore();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClose = useCallback(() => {
    setSearchOpen(false);
    setQuery("");
    setResults([]);
    setIsLoading(false);
    setSearchError(null);
  }, [setSearchOpen]);

  // Keyboard shortcuts (Cmd+K / Ctrl+K / / / Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(!isSearchOpen);
      } else if (e.key === "/" && !isEditable) {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === "Escape" && isSearchOpen) {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSearchOpen, setSearchOpen, handleClose]);

  // Focus input when modal opens
  useEffect(() => {
    if (isSearchOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isSearchOpen]);

  // Debounced live search query with request cancellation
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }

    const controller = new AbortController();
    let isCancelled = false;

    const timeout = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/products/search?q=${encodeURIComponent(trimmed)}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await res.json().catch(() => null);

        if (isCancelled) return;

        if (!res.ok || !data?.success || !Array.isArray(data.data)) {
          setResults([]);
          setSearchError(
            data?.error || "Search is temporarily unavailable. Please try again."
          );
          return;
        }

        setSearchError(null);
        setResults(data.data);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        console.error("Search fetch error:", err);
        if (!isCancelled) {
          setResults([]);
          setSearchError("Unable to search right now. Check your connection and try again.");
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }, 250);

    return () => {
      isCancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setSearchError(null);
    if (!val.trim()) {
      setResults([]);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) {
      handleClose();
      startTransition(() => {
        router.push(`/shop?search=${encodeURIComponent(q)}`);
      });
    }
  };

  const handleSelectProduct = (slug: string) => {
    handleClose();
    startTransition(() => {
      router.push(`/products/${slug}`);
    });
  };

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 md:p-10 animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-md transition-opacity"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Floating Modal Panel */}
      <div
        className="relative z-10 w-full max-w-2xl bg-surface border border-border/80 shadow-2xl rounded-2xl sm:rounded-3xl overflow-hidden mt-12 sm:mt-16 animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
        aria-label="Fragrance Search"
      >
        {/* Search Bar Input */}
        <form onSubmit={handleSubmit} className="relative border-b border-border/60">
          <div className="flex items-center px-4 sm:px-5 h-16 sm:h-18 gap-2">
            <button
              type="submit"
              className="p-1 text-gold hover:text-gold-dark dark:hover:text-gold-light transition-colors shrink-0 cursor-pointer"
              aria-label="Search catalog"
            >
              <Search className="h-5 w-5" />
            </button>
            <input
              ref={inputRef}
              type="text"
              enterKeyHint="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Search by scent name, note (Oud, Rose, Amber)..."
              className="w-full bg-transparent text-sm sm:text-base font-light tracking-wide text-foreground placeholder:text-muted focus:outline-hidden"
              autoComplete="off"
              spellCheck="false"
            />
            {isLoading && (
              <Loader2 className="h-4 w-4 text-gold animate-spin shrink-0 mx-1" />
            )}
            {query && !isLoading && (
              <button
                type="button"
                onClick={() => handleQueryChange("")}
                className="p-1 text-muted hover:text-foreground transition-colors cursor-pointer"
                aria-label="Clear search input"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-full hover:bg-surface-warm/60 text-muted hover:text-foreground transition-colors cursor-pointer"
              aria-label="Close search modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </form>

        {/* Modal Body: Results or Quick Suggestions */}
        <div className="max-h-[60vh] overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Search Error */}
          {searchError && !isLoading && (
            <div className="py-8 text-center space-y-2.5">
              <AlertCircle className="h-6 w-6 text-rose-500 mx-auto" />
              <p className="text-sm font-medium text-foreground">{searchError}</p>
              <button
                type="button"
                onClick={() => handleQueryChange(query)}
                className="inline-block mt-2 px-5 py-2 rounded-full border border-border hover:border-gold text-xs font-medium text-foreground hover:text-gold transition-colors cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Active Results */}
          {!searchError && results.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs tracking-widest uppercase text-muted font-medium pb-2 border-b border-border/40">
                <span>Matching Fragrances ({results.length})</span>
                <span className="text-[10px] text-gold">Press Enter for all</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {results.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => handleSelectProduct(product.slug)}
                    className="group flex items-center gap-3.5 p-3 rounded-xl border border-border/60 hover:border-gold/60 hover:bg-surface-warm/40 transition-all text-left cursor-pointer"
                  >
                    <div className="relative w-14 h-16 rounded-lg overflow-hidden bg-surface-warm shrink-0 border border-border/40">
                      <Image
                        src={optimizeCloudinaryUrl(product.image, 160)}
                        alt={product.name}
                        fill
                        sizes="60px"
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="font-serif text-sm font-medium text-foreground group-hover:text-gold transition-colors truncate">
                        {product.name}
                      </h4>
                      <p className="text-xs font-serif font-normal text-gold mt-1">
                        {formatPKR(product.price)}
                      </p>
                    </div>

                    <ArrowRight className="h-4 w-4 text-muted group-hover:text-gold group-hover:translate-x-0.5 transition-all shrink-0 opacity-0 group-hover:opacity-100" />
                  </button>
                ))}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="w-full py-2.5 px-4 text-xs uppercase tracking-widest text-center text-gold hover:text-gold-light hover:bg-surface-warm/50 rounded-lg transition-colors font-medium cursor-pointer"
                >
                  View complete catalog results for &quot;{query}&quot; &rarr;
                </button>
              </div>
            </div>
          )}

          {/* No results message */}
          {!searchError &&
            query.trim().length >= 1 &&
            !isLoading &&
            results.length === 0 && (
              <div className="py-10 text-center space-y-3">
                <Search className="h-6 w-6 text-gold/60 mx-auto" />
                <p className="text-sm font-serif text-foreground">
                  No bespoke creations found for &quot;{query}&quot;
                </p>
                <p className="text-xs text-muted font-light max-w-sm mx-auto">
                  Try searching for primary notes like Oud, Amber, Taif Rose, Vanilla, or browse our complete catalog.
                </p>
                <Link
                  href="/shop"
                  onClick={handleClose}
                  className="inline-block mt-3 px-6 py-2 bg-gold/15 text-gold hover:bg-gold hover:text-charcoal text-xs uppercase tracking-widest rounded-full transition-all font-medium"
                >
                  Browse All Fragrances
                </Link>
              </div>
            )}

          {/* Quick Suggestions (Shown when query is empty) */}
          {query.trim().length === 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-gold shrink-0" />
                <span>Popular Fragrance Searches</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => handleQueryChange(term)}
                    className="px-3.5 py-1.5 rounded-full text-xs border border-border/80 bg-surface-warm/40 text-foreground/80 hover:text-gold hover:border-gold/60 hover:bg-surface-warm transition-all cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>

              <div className="pt-4 border-t border-border/40 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <Link
                  href="/shop?category=oriental-oud"
                  onClick={handleClose}
                  className="p-3 rounded-xl border border-border/50 hover:border-gold/50 hover:bg-surface-warm/30 transition-all"
                >
                  <span className="block text-xs font-serif font-medium text-foreground">Oud &amp; Woods</span>
                  <span className="text-[10px] text-muted tracking-wider">Aged Resins</span>
                </Link>

                <Link
                  href="/shop?category=floral-rose"
                  onClick={handleClose}
                  className="p-3 rounded-xl border border-border/50 hover:border-gold/50 hover:bg-surface-warm/30 transition-all"
                >
                  <span className="block text-xs font-serif font-medium text-foreground">Floral &amp; Rose</span>
                  <span className="text-[10px] text-muted tracking-wider">Taif Valley</span>
                </Link>

                <Link
                  href="/shop?category=woody-amber"
                  onClick={handleClose}
                  className="p-3 rounded-xl border border-border/50 hover:border-gold/50 hover:bg-surface-warm/30 transition-all"
                >
                  <span className="block text-xs font-serif font-medium text-foreground">Warm Amber</span>
                  <span className="text-[10px] text-muted tracking-wider">Nocturne</span>
                </Link>

                <Link
                  href="/shop?category=attar-pure-oils"
                  onClick={handleClose}
                  className="p-3 rounded-xl border border-border/50 hover:border-gold/50 hover:bg-surface-warm/30 transition-all"
                >
                  <span className="block text-xs font-serif font-medium text-foreground">Pure Attars</span>
                  <span className="text-[10px] text-muted tracking-wider">Zero Alcohol</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Tip */}
        <div className="px-6 py-3 bg-surface-warm/30 border-t border-border/40 flex items-center justify-between text-[11px] text-muted">
          <span>Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">ESC</kbd> to exit</span>
          <span>Fast courier across Pakistan</span>
        </div>
      </div>
    </div>
  );
}
