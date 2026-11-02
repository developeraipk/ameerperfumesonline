import { ProductService, ProductFilterParams } from "@/services/product-service";
import { ProductCard } from "@/components/products/product-card";
import { ProductFilters } from "@/components/products/product-filters";
import { FragranceGender } from "@prisma/client";

interface ShopPageProps {
  searchParams: Promise<{
    category?: string;
    gender?: string;
    size?: string;
    search?: string;
    sort?: string;
    page?: string;
  }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const resolvedParams = await searchParams;

  const categorySlug = resolvedParams.category;
  const gender = resolvedParams.gender as FragranceGender | undefined;
  const size = resolvedParams.size;
  const search = resolvedParams.search;
  const sortBy = (resolvedParams.sort as ProductFilterParams["sortBy"]) || "featured";
  const page = resolvedParams.page ? parseInt(resolvedParams.page, 10) : 1;

  const [categories, catalogData] = await Promise.all([
    ProductService.getCategories(),
    ProductService.getProducts({
      categorySlug,
      gender,
      size,
      search,
      sortBy,
      page,
      limit: 12,
    }),
  ]);

  const { products, total } = catalogData;

  const activeCategory = categories.find((c) => c.slug === categorySlug);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      {/* Category / Collection Title Header */}
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-[11px] uppercase tracking-[0.3em] text-gold-dark font-medium block mb-2">
          {activeCategory ? "Artisanal Category" : "Full Olfactory Spectrum"}
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-light tracking-wide text-foreground">
          {activeCategory ? activeCategory.name : "The Fragrance Catalog"}
        </h1>
        <p className="mt-3 text-xs sm:text-sm text-muted font-light leading-relaxed">
          {activeCategory?.description ||
            "Explore our complete repertoire of Extrait de Parfum, Eau de Parfum, and concentrated attar oils crafted for distinction."}
        </p>
      </div>

      {/* Main Grid & Filters */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 lg:gap-12 items-start">
        {/* Left: Filter Sidebar */}
        <aside className="lg:col-span-1">
          <ProductFilters
            categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
            currentCategory={categorySlug}
            currentGender={gender}
            currentSize={size}
            currentSearch={search}
            currentSort={sortBy}
          />
        </aside>

        {/* Right: Products Grid */}
        <section className="lg:col-span-3">
          <div className="flex items-center justify-between mb-6 pb-2 border-b border-border/40 text-xs text-muted">
            <span>
              Showing <strong className="text-foreground">{products.length}</strong> of{" "}
              <strong className="text-foreground">{total}</strong> formulations
            </span>
          </div>

          {products.length === 0 ? (
            <div className="border border-dashed border-border p-16 text-center">
              <h3 className="font-serif text-xl font-light text-foreground">
                No Fragrances Found
              </h3>
              <p className="mt-2 text-xs text-muted max-w-sm mx-auto leading-relaxed">
                We could not find any fragrances matching your current filter criteria. Try adjusting your collection, size, or search terms.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  id={p.id}
                  name={p.name}
                  slug={p.slug}
                  brand={p.brand}
                  fragranceFamily={p.fragranceFamily}
                  shortDescription={p.shortDescription}
                  isFeatured={p.isFeatured}
                  isBestseller={p.isBestseller}
                  images={p.images.map((img) => ({ url: img.url, altText: img.altText }))}
                  variants={p.variants.map((v) => ({
                    size: v.size,
                    price: v.price.toString(),
                    compareAtPrice: v.compareAtPrice ? v.compareAtPrice.toString() : null,
                    stockQuantity: v.stockQuantity,
                  }))}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
