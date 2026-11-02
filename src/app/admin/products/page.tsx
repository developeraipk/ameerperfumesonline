import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { ProductListTable } from "@/components/admin/product-list-table";
import { Plus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    include: {
      images: { orderBy: { displayOrder: "asc" } },
      variants: { orderBy: { price: "asc" } },
      categories: { include: { category: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const formattedProducts = products.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    status: p.status,
    brand: p.brand,
    images: p.images.map((img) => ({
      id: img.id,
      url: img.url,
      altText: img.altText,
      isPrimary: img.isPrimary,
    })),
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      size: v.size,
      price: Number(v.price),
      stockQuantity: v.stockQuantity,
      isAvailable: v.isAvailable,
    })),
    categories: p.categories.map((c) => ({
      category: { id: c.category.id, name: c.category.name },
    })),
  }));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-medium tracking-tight text-foreground">
            Product Catalog
          </h1>
          <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">
            Manage fragrance creations, sizes, pricing, and stock levels
          </p>
        </div>

        <Link href="/admin/products/new">
          <Button variant="gold" size="sm" className="gap-2">
            <Plus className="w-4 h-4" />
            New Perfume
          </Button>
        </Link>
      </div>

      {/* Product Table with local filter/search and instant actions */}
      <ProductListTable initialProducts={formattedProducts} />
    </div>
  );
}
