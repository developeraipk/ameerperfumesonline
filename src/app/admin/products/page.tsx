import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { assertAdminPageAccess } from "@/lib/auth-utils";
import { ProductListTable } from "@/components/admin/product-list-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Plus, Package } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await assertAdminPageAccess();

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
      <AdminPageHeader
        title="Perfumes Catalog"
        description={`Manage fragrance formulations, bottle sizes, pricing, and stock. ${products.length} perfumes listed.`}
        icon={Package}
        actions={
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-700 dark:hover:bg-neutral-100 shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Perfume
          </Link>
        }
      />
      <ProductListTable initialProducts={formattedProducts} />
    </div>
  );
}
