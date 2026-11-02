import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Package, Layers, AlertTriangle, Plus, ArrowRight } from "lucide-react";
import { ProductStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    totalProducts,
    activeProducts,
    totalCategories,
    lowStockVariants,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { status: ProductStatus.ACTIVE } }),
    prisma.category.count(),
    prisma.productVariant.findMany({
      where: {
        stockQuantity: { lte: 5 },
        isAvailable: true,
        product: { status: ProductStatus.ACTIVE },
      },
      include: {
        product: { select: { name: true, slug: true } },
      },
      take: 5,
    }),
  ]);

  return (
    <div className="space-y-8">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-foreground tracking-tight">
            Dashboard Overview
          </h2>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mt-1">
            Storefront Inventory & Catalog Health
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/admin/products/new">
            <Button variant="gold" size="sm" className="gap-2">
              <Plus className="w-4 h-4" />
              Add Product
            </Button>
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Total Products
            </CardTitle>
            <Package className="w-4 h-4 text-gold" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-semibold">{totalProducts}</div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {activeProducts} published active in store
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Categories
            </CardTitle>
            <Layers className="w-4 h-4 text-gold" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-semibold">{totalCategories}</div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Active fragrance families & collections
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Low Stock Warnings
            </CardTitle>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-semibold text-amber-600">
              {lowStockVariants.length}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Variants with 5 or fewer units left
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Catalog Quick Links
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link
              href="/admin/products"
              className="text-xs text-gold-dark hover:underline flex items-center justify-between font-medium"
            >
              <span>Manage Products</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/admin/categories"
              className="text-xs text-gold-dark hover:underline flex items-center justify-between font-medium"
            >
              <span>Manage Categories</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Alerts Table */}
      {lowStockVariants.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm uppercase tracking-wider font-semibold text-foreground flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Low Stock Variants Requiring Restock
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              {lowStockVariants.map((v) => (
                <div key={v.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-medium text-foreground">{v.product.name}</span>
                    <span className="text-muted-foreground ml-2">
                      ({v.size} - SKU: {v.sku})
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-semibold text-amber-600">
                      {v.stockQuantity} units left
                    </span>
                    <Link
                      href={`/admin/products/${v.productId}/edit`}
                      className="text-gold-dark hover:underline font-medium uppercase tracking-wider text-[11px]"
                    >
                      Update
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
