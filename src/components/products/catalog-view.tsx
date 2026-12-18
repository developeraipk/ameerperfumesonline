"use client";

import { useState, useEffect, useTransition, useId, useCallback } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  SlidersHorizontal,
  Search,
  X,
  ArrowUpDown,
  RotateCcw,
  PackageOpen,
  Check,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export interface CategoryOption {
  id: string;
  name: string;
  slug: string;
  count?: number;
  description?: string | null;
}

export interface CatalogViewProps {
  categories: CategoryOption[];
  total: number;
  currentCategory?: string;
  currentGender?: string;
  currentSize?: string;
  currentSearch?: string;
  currentSort?: string;
  currentPage?: number;
  totalPages?: number;
  children: React.ReactNode;
}

const GENDERS = [
  { label: "All Character", value: "all" },
  { label: "Unisex", value: "UNISEX" },
  { label: "For Men", value: "MEN" },
  { label: "For Women", value: "WOMEN" },
];

const SIZES = ["30ml", "50ml", "100ml"];

const SORTS = [
  { label: "Featured Selection", value: "featured" },
  { label: "Bestsellers First", value: "bestseller" },
  { label: "Price: Low to High", value: "price-asc" },
  { label: "Price: High to Low", value: "price-desc" },
  { label: "Newest Extractions", value: "newest" },
];

export function CatalogView({
  categories,
  total,
  currentCategory,
  currentGender,
  currentSize,
  currentSearch = "",
  currentSort = "featured",
  currentPage = 1,
  totalPages = 1,
  children,
}: CatalogViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [searchVal, setSearchVal] = useState(currentSearch);
  const [prevPropSearch, setPrevPropSearch] = useState(currentSearch);
  if (prevPropSearch !== currentSearch) {
    setPrevPropSearch(currentSearch);
    setSearchVal(currentSearch);
  }
  const [drawerOpen, setDrawerOpen] = useState(false);
  const searchInputId = useId();

  // Helper to push query params
  const applyParam = useCallback(
    (key: string, value?: string, resetPage = true) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "all") {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      if (resetPage) {
        params.delete("page");
      }
      const queryString = params.toString();
      startTransition(() => {
        router.push(queryString ? `${pathname}?${queryString}` : pathname, {
          scroll: false,
        });
      });
    },
    [pathname, router, searchParams]
  );

  // Debounced live search when typing in the catalog search bar
  useEffect(() => {
    const trimmed = searchVal.trim();
    const activeTrimmed = currentSearch.trim();
    if (trimmed === activeTrimmed) return;

    const timer = setTimeout(() => {
      applyParam("search", trimmed || undefined);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchVal, currentSearch, applyParam]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyParam("search", searchVal.trim());
  };

  const clearAllFilters = () => {
    setSearchVal("");
    startTransition(() => {
      router.push(pathname, { scroll: false });
    });
    setDrawerOpen(false);
  };

  const activeCategory = categories.find((c) => c.slug === currentCategory);

  // Count active non-default filters
  const activeFilterCount = [
    currentCategory,
    currentGender && currentGender !== "all" ? currentGender : null,
    currentSize,
    currentSearch,
  ].filter(Boolean).length;

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      {/* 1. CLEAN LUXURY HEADER */}
      <div className="text-center max-w-3xl mx-auto pt-2 pb-2">
        <span className="text-[11px] uppercase tracking-[0.3em] text-gold-dark dark:text-gold font-semibold block mb-2">
          {activeCategory ? "Artisanal Category" : "Full Olfactory Spectrum"}
        </span>
        <h1 className="font-cinzel text-3xl sm:text-4xl md:text-5xl font-light tracking-wide text-foreground">
          {activeCategory ? activeCategory.name : "The Fragrance Catalog"}
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-muted font-light leading-relaxed max-w-xl mx-auto">
          {activeCategory?.description ||
            "Explore our complete repertoire of Extrait de Parfum, Eau de Parfum, and concentrated attar oils crafted for distinction."}
        </p>
      </div>

      {/* 2. CLEAN FULL-WIDTH CONTROL TOOLBAR */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3.5 pb-2">
        {/* Left: Filter Trigger Button & Quick Gender Switch */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border/80 bg-surface/90 hover:border-gold hover:text-gold-dark dark:hover:text-gold text-xs uppercase tracking-wider font-semibold text-foreground transition-all cursor-pointer shadow-2xs"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-gold" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="h-4.5 w-4.5 rounded-full bg-gold text-charcoal text-[10px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Quick Gender Chips */}
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface/60 border border-border/70 text-xs">
            {GENDERS.map((g) => {
              const isActive = (currentGender || "all") === g.value;
              return (
                <button
                  key={g.value}
                  onClick={() => applyParam("gender", g.value)}
                  className={`px-3 py-1 rounded-full text-[11px] tracking-wider transition-all cursor-pointer font-medium ${
                    isActive
                      ? "bg-charcoal dark:bg-gold text-white dark:text-charcoal font-bold shadow-2xs"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Search Input & Sort Dropdown */}
        <div className="flex items-center gap-2.5 flex-1 md:flex-initial justify-between md:justify-end">
          {/* Minimalist Search Box */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex-1 sm:w-64 md:w-72"
          >
            <label htmlFor={searchInputId} className="sr-only">
              Search Fragrances
            </label>
            <button
              type="submit"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-gold transition-colors cursor-pointer"
              aria-label="Run search"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
            <input
              id={searchInputId}
              type="text"
              enterKeyHint="search"
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              placeholder="Search by name, notes, oud..."
              className="w-full rounded-full border border-border/80 bg-surface/80 pl-9 pr-8 py-2 text-xs text-foreground placeholder:text-muted/70 focus:border-gold focus:outline-hidden transition-colors"
            />
            {searchVal && (
              <button
                type="button"
                onClick={() => {
                  setSearchVal("");
                  applyParam("search", undefined);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground p-0.5 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          {/* Clean Sort Dropdown */}
          <div className="relative inline-flex items-center shrink-0">
            <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 h-3 w-3 text-gold pointer-events-none" />
            <select
              value={currentSort}
              onChange={(e) => applyParam("sort", e.target.value)}
              aria-label="Sort products by"
              className="rounded-full border border-border/80 bg-surface/80 pl-8 pr-7 py-2 text-xs text-foreground font-medium focus:border-gold focus:outline-hidden cursor-pointer transition-colors shadow-2xs"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 4. ACTIVE FILTER CHIPS (Minimalist removable badges) */}
      {activeFilterCount > 0 && (
        <div className="flex items-center gap-2 flex-wrap text-xs pt-1">
          <span className="text-muted text-[11px] uppercase tracking-wider font-semibold">
            Active:
          </span>

          {currentCategory && (
            <button
              onClick={() => applyParam("category", undefined)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 text-gold-dark dark:text-gold border border-gold/40 text-[11px] font-medium hover:bg-gold/25 transition-colors cursor-pointer"
            >
              <span>{activeCategory?.name || currentCategory}</span>
              <X className="h-3 w-3" />
            </button>
          )}

          {currentGender && currentGender !== "all" && (
            <button
              onClick={() => applyParam("gender", undefined)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 text-gold-dark dark:text-gold border border-gold/40 text-[11px] font-medium hover:bg-gold/25 transition-colors cursor-pointer"
            >
              <span>{currentGender}</span>
              <X className="h-3 w-3" />
            </button>
          )}

          {currentSize && (
            <button
              onClick={() => applyParam("size", undefined)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 text-gold-dark dark:text-gold border border-gold/40 text-[11px] font-medium hover:bg-gold/25 transition-colors cursor-pointer"
            >
              <span>{currentSize}</span>
              <X className="h-3 w-3" />
            </button>
          )}

          {currentSearch && (
            <button
              onClick={() => {
                setSearchVal("");
                applyParam("search", undefined);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 text-gold-dark dark:text-gold border border-gold/40 text-[11px] font-medium hover:bg-gold/25 transition-colors cursor-pointer"
            >
              <span>&quot;{currentSearch}&quot;</span>
              <X className="h-3 w-3" />
            </button>
          )}

          <button
            onClick={clearAllFilters}
            className="text-[11px] text-muted hover:text-rose-500 underline underline-offset-4 ml-1 cursor-pointer transition-colors"
          >
            Clear All
          </button>
        </div>
      )}

      {/* 5. FULL-WIDTH SPACIOUS PRODUCT GRID (No heavy left sidebar squeezing cards) */}
      <section className="w-full">
        <div className={isPending ? "opacity-60 transition-opacity" : "opacity-100 transition-opacity"}>
          {total === 0 ? (
            <div className="rounded-3xl border border-dashed border-border/80 bg-surface/40 p-12 sm:p-16 text-center space-y-4 my-8">
              <div className="h-14 w-14 rounded-full border border-gold/40 bg-gold/10 flex items-center justify-center text-gold mx-auto">
                <PackageOpen className="h-7 w-7 stroke-1" />
              </div>
              <div>
                <h3 className="font-serif text-xl sm:text-2xl font-light text-foreground">
                  No Fragrances Found
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-muted max-w-md mx-auto leading-relaxed font-light">
                  We could not locate any formulations matching your filter criteria. Try adjusting your collection, size, or search terms.
                </p>
              </div>
              <div className="pt-2 flex items-center justify-center gap-3">
                <Button onClick={clearAllFilters} className="rounded-full px-6">
                  Reset All Filters
                </Button>
              </div>
            </div>
          ) : (
            <>
              {children}

              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={currentPage <= 1 || isPending}
                    onClick={() =>
                      applyParam(
                        "page",
                        currentPage - 1 <= 1 ? undefined : String(currentPage - 1),
                        false
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-border/80 bg-surface text-xs font-medium text-foreground hover:border-gold hover:text-gold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </button>

                  <span className="text-xs font-medium text-muted px-2">
                    Page <strong className="text-foreground">{currentPage}</strong> of{" "}
                    <strong className="text-foreground">{totalPages}</strong>
                  </span>

                  <button
                    type="button"
                    disabled={currentPage >= totalPages || isPending}
                    onClick={() => applyParam("page", String(currentPage + 1), false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-border/80 bg-surface text-xs font-medium text-foreground hover:border-gold hover:text-gold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* 6. CLEAN SLIDE-OVER FILTER DRAWER (Available on Demand, Never Cluttering the Screen) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
          />

          {/* Slide-over panel */}
          <div className="relative ml-auto w-full max-w-sm bg-background border-l border-border h-full flex flex-col shadow-2xl z-10 animate-in slide-in-from-right duration-300">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-gold" />
                <h3 className="font-serif text-lg font-medium text-foreground">
                  Filter Formulations
                </h3>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1 rounded-full text-muted hover:text-foreground cursor-pointer"
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Collections */}
              <div>
                <h4 className="text-xs uppercase tracking-[0.2em] font-bold text-foreground mb-3">
                  Collections
                </h4>
                <div className="space-y-1.5">
                  <button
                    onClick={() => applyParam("category", undefined)}
                    className={`w-full text-left text-xs tracking-wider py-2 px-3 rounded-xl transition-colors flex items-center justify-between cursor-pointer ${
                      !currentCategory
                        ? "bg-gold/15 text-gold-dark dark:text-gold font-bold"
                        : "text-muted hover:text-foreground bg-surface/50"
                    }`}
                  >
                    <span>All Formulations</span>
                    {!currentCategory && <Check className="h-3.5 w-3.5 text-gold" />}
                  </button>
                  {categories.map((cat) => {
                    const isSel = currentCategory === cat.slug;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => applyParam("category", cat.slug)}
                        className={`w-full text-left text-xs tracking-wider py-2 px-3 rounded-xl transition-colors flex items-center justify-between cursor-pointer ${
                          isSel
                            ? "bg-gold/15 text-gold-dark dark:text-gold font-bold"
                            : "text-muted hover:text-foreground bg-surface/50"
                        }`}
                      >
                        <span>{cat.name}</span>
                        {isSel && <Check className="h-3.5 w-3.5 text-gold" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gender */}
              <div>
                <h4 className="text-xs uppercase tracking-[0.2em] font-bold text-foreground mb-3">
                  Olfactory Character
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {GENDERS.map((g) => {
                    const isSel = (currentGender || "all") === g.value;
                    return (
                      <button
                        key={g.value}
                        onClick={() => applyParam("gender", g.value)}
                        className={`py-2.5 px-3 rounded-xl border text-xs tracking-wider transition-all text-center cursor-pointer ${
                          isSel
                            ? "border-gold bg-gold/15 text-gold-dark dark:text-gold font-bold"
                            : "border-border bg-surface text-muted"
                        }`}
                      >
                        {g.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Flacon Sizes */}
              <div>
                <h4 className="text-xs uppercase tracking-[0.2em] font-bold text-foreground mb-3">
                  Flacon Size
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => applyParam("size", undefined)}
                    className={`py-2.5 px-3 rounded-xl border text-xs tracking-wider transition-all text-center cursor-pointer ${
                      !currentSize
                        ? "border-gold bg-gold/15 text-gold-dark dark:text-gold font-bold"
                        : "border-border bg-surface text-muted"
                    }`}
                  >
                    All Sizes
                  </button>
                  {SIZES.map((sz) => {
                    const isSel = currentSize === sz;
                    return (
                      <button
                        key={sz}
                        onClick={() => applyParam("size", sz)}
                        className={`py-2.5 px-3 rounded-xl border text-xs tracking-wider transition-all text-center cursor-pointer ${
                          isSel
                            ? "border-gold bg-gold/15 text-gold-dark dark:text-gold font-bold"
                            : "border-border bg-surface text-muted"
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sticky Bottom Actions */}
            <div className="p-4 border-t border-border bg-background flex items-center gap-3">
              <Button
                variant="outline"
                onClick={clearAllFilters}
                className="flex-1 rounded-full text-xs uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                <span>Reset</span>
              </Button>
              <Button
                onClick={() => setDrawerOpen(false)}
                className="flex-1 rounded-full text-xs uppercase bg-charcoal dark:bg-gold text-white dark:text-charcoal font-bold"
              >
                Apply ({total})
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
