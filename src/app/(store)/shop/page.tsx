import { ProductService, ProductFilterParams } from "@/services/product-service";
import { ProductCard } from "@/components/products/product-card";
import { CatalogView } from "@/components/products/catalog-view";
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

  const formattedCategories = categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    count: c._count.products,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <CatalogView
        categories={formattedCategories}
        total={total}
        currentCategory={categorySlug}
        currentGender={gender}
        currentSize={size}
        currentSearch={search}
        currentSort={sortBy}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              id={p.id}
              name={p.name}
              slug={p.slug}
              brand={p.brand}
              shortDescription={p.shortDescription}
              isFeatured={p.isFeatured}
              isBestseller={p.isBestseller}
              images={p.images.map((img) => ({ url: img.url, altText: img.altText }))}
              variants={p.variants.map((v) => ({
                id: v.id,
                sku: v.sku,
                size: v.size,
                price: v.price.toString(),
                compareAtPrice: v.compareAtPrice ? v.compareAtPrice.toString() : null,
                stockQuantity: v.stockQuantity,
              }))}
            />
          ))}
        </div>
      </CatalogView>
    </div>
  );
}
