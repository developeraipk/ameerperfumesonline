"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Filter, X, Search } from "lucide-react";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

interface ProductFiltersProps {
  categories: CategoryOption[];
  currentCategory?: string;
  currentSort?: string;
  currentSearch?: string;
  currentSize?: string;
  currentGender?: string;
}

export function ProductFilters({
  categories,
  currentCategory,
  currentSort = "featured",
  currentSearch = "",
  currentSize,
  currentGender,
}: ProductFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const [searchVal, setSearchVal] = useState(currentSearch);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const applyParam = (key: string, value?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "all") {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page"); // reset pagination
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyParam("search", searchVal.trim());
  };

  const clearAllFilters = () => {
    setSearchVal("");
    startTransition(() => {
      router.push(pathname);
    });
  };

  const SIZES = ["30ml", "50ml", "100ml"];
  const GENDERS = [
    { label: "All", value: "all" },
    { label: "Unisex", value: "UNISEX" },
    { label: "For Men", value: "MEN" },
    { label: "For Women", value: "WOMEN" },
  ];
  const SORTS = [
    { label: "Featured Selection", value: "featured" },
    { label: "Bestsellers First", value: "bestseller" },
    { label: "Price: Low to High", value: "price-asc" },
    { label: "Price: High to Low", value: "price-desc" },
    { label: "Newest Extractions", value: "newest" },
  ];

  return (
    <div className="space-y-6">
      {/* Top Search & Mobile Trigger */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6 border-b border-border">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input
            type="text"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder="Search notes, oud, names..."
            className="w-full bg-surface border border-border px-10 py-2.5 text-xs text-foreground placeholder:text-muted focus:border-gold focus:outline-none transition-colors"
          />
        </form>

        {/* Sort & Mobile Filter Toggle */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <button
            onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
            className="lg:hidden inline-flex items-center gap-2 border border-border bg-surface px-4 py-2.5 text-xs uppercase tracking-wider font-medium text-foreground hover:border-gold"
          >
            <Filter className="h-3.5 w-3.5 text-gold" />
            <span>Filters</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted hidden md:inline">Sort:</span>
            <select
              value={currentSort}
              onChange={(e) => applyParam("sort", e.target.value)}
              className="bg-surface border border-border px-3 py-2.5 text-xs text-foreground focus:border-gold focus:outline-none cursor-pointer"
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

      {/* Filter Sidebar (Desktop & Mobile Drawer) */}
      <div
        className={`${
          mobileFilterOpen ? "fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex" : "hidden"
        } lg:static lg:block lg:bg-transparent lg:z-auto`}
      >
        <div
          className={`${
            mobileFilterOpen
              ? "w-4/5 max-w-sm bg-surface p-6 h-full overflow-y-auto ml-auto"
              : "w-full"
          }`}
        >
          {mobileFilterOpen && (
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-border lg:hidden">
              <h3 className="font-serif text-lg text-foreground">Filter Catalog</h3>
              <button onClick={() => setMobileFilterOpen(false)}>
                <X className="h-5 w-5 text-muted" />
              </button>
            </div>
          )}

          <div className="space-y-8">
            {/* Categories */}
            <div>
              <h4 className="text-xs uppercase tracking-[0.2em] font-medium text-foreground mb-3">
                Collections
              </h4>
              <div className="flex flex-col space-y-2">
                <button
                  onClick={() => applyParam("category", undefined)}
                  className={`text-left text-xs tracking-wider transition-colors py-1 ${
                    !currentCategory
                      ? "text-gold font-semibold"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  All Perfumes
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => applyParam("category", cat.slug)}
                    className={`text-left text-xs tracking-wider transition-colors py-1 ${
                      currentCategory === cat.slug
                        ? "text-gold font-semibold"
                        : "text-muted hover:text-foreground"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Gender Classification */}
            <div>
              <h4 className="text-xs uppercase tracking-[0.2em] font-medium text-foreground mb-3">
                Gender
              </h4>
              <div className="flex flex-wrap gap-2">
                {GENDERS.map((g) => (
                  <button
                    key={g.value}
                    onClick={() => applyParam("gender", g.value)}
                    className={`px-3 py-1.5 border text-xs tracking-wider transition-all ${
                      (currentGender || "all") === g.value
                        ? "border-gold bg-gold/10 text-gold-dark font-medium"
                        : "border-border text-muted hover:border-gold/50"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sizes */}
            <div>
              <h4 className="text-xs uppercase tracking-[0.2em] font-medium text-foreground mb-3">
                Flacon Size
              </h4>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => applyParam("size", undefined)}
                  className={`px-3 py-1.5 border text-xs tracking-wider transition-all ${
                    !currentSize
                      ? "border-gold bg-gold/10 text-gold-dark font-medium"
                      : "border-border text-muted hover:border-gold/50"
                  }`}
                >
                  Any Size
                </button>
                {SIZES.map((sz) => (
                  <button
                    key={sz}
                    onClick={() => applyParam("size", sz)}
                    className={`px-3 py-1.5 border text-xs tracking-wider transition-all ${
                      currentSize === sz
                        ? "border-gold bg-gold/10 text-gold-dark font-medium"
                        : "border-border text-muted hover:border-gold/50"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Reset */}
            {(currentCategory || currentSearch || currentSize || currentGender) && (
              <div className="pt-2">
                <Button
                  onClick={clearAllFilters}
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                >
                  Clear All Filters
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
