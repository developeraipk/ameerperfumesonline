"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { formatPKR } from "@/lib/format";
import { toast } from "sonner";
import {
  Search,
  Edit2,
  Archive,
  RotateCcw,
  ExternalLink,
  Package,
} from "lucide-react";
import { ProductStatus } from "@prisma/client";

export interface AdminProductListItem {
  id: string;
  name: string;
  slug: string;
  status: ProductStatus;
  brand: string;
  images: { id: string; url: string; altText: string | null; isPrimary: boolean }[];
  variants: { id: string; sku: string; size: string; price: number | string | { toString(): string }; stockQuantity: number; isAvailable: boolean }[];
  categories: { category: { id: string; name: string } }[];
}

interface ProductListTableProps {
  initialProducts: AdminProductListItem[];
}

export function ProductListTable({ initialProducts }: ProductListTableProps) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Filter products locally
  const filtered = products.filter((p) => {
    const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
    const matchesSearch =
      search === "" ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase()) ||
      p.variants.some((v) => v.sku.toLowerCase().includes(search.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  const handleArchive = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to archive "${name}"? It will be hidden from the public storefront.`)) {
      return;
    }

    try {
      setLoadingId(id);
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to archive product");
      }

      toast.success(`Archived "${name}" successfully.`);
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: ProductStatus.ARCHIVED } : p))
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to archive product";
      toast.error(msg);
    } finally {
      setLoadingId(null);
    }
  };

  const handleRestore = async (id: string, name: string) => {
    try {
      setLoadingId(id);
      const res = await fetch(`/api/admin/products/${id}/restore`, {
        method: "POST",
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to restore product");
      }

      toast.success(`Restored "${name}" to active status.`);
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: ProductStatus.ACTIVE } : p))
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to restore product";
      toast.error(msg);
    } finally {
      setLoadingId(null);
    }
  };

  const getStatusBadge = (status: ProductStatus) => {
    switch (status) {
      case ProductStatus.ACTIVE:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
            Active
          </span>
        );
      case ProductStatus.DRAFT:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-amber-500/10 text-amber-600 border border-amber-500/20">
            Draft
          </span>
        );
      case ProductStatus.ARCHIVED:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-zinc-500/10 text-zinc-600 border border-zinc-500/20">
            Archived
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        {/* Status filter tabs */}
        <div className="flex items-center gap-1 bg-surface-warm p-1 rounded-sm border border-border">
          {(["ALL", "ACTIVE", "DRAFT", "ARCHIVED"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 text-xs uppercase tracking-wider font-medium rounded-sm transition-colors ${
                statusFilter === s
                  ? "bg-foreground text-background shadow-xs font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, SKU..."
            className="pl-9 h-9 text-xs"
          />
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-background border border-border rounded-sm overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-warm border-b border-border uppercase tracking-widest text-[10px] text-muted-foreground font-semibold">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Variants & Stock</th>
                <th className="py-3 px-4">Price Range</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-muted-foreground">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm font-medium">No products found</p>
                    <p className="text-[11px] mt-1">Try adjusting your filters or search terms.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((product) => {
                  const primaryImage = product.images[0]?.url || "/images/placeholder.jpg";
                  const totalStock = product.variants.reduce((acc, v) => acc + v.stockQuantity, 0);
                  const minPrice = Math.min(...product.variants.map((v) => Number(v.price)));
                  const maxPrice = Math.max(...product.variants.map((v) => Number(v.price)));

                  return (
                    <tr key={product.id} className="hover:bg-surface-warm/50 transition-colors">
                      {/* Product Thumbnail & Details */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-14 bg-surface-warm shrink-0 overflow-hidden border border-border">
                            <Image
                              src={primaryImage}
                              alt={product.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div>
                            <span className="font-serif font-medium text-foreground text-sm block">
                              {product.name}
                            </span>
                            <span className="text-[11px] text-muted-foreground block">
                              /{product.slug}
                            </span>
                            {product.categories.length > 0 && (
                              <div className="flex gap-1 mt-1">
                                {product.categories.map((c) => (
                                  <span
                                    key={c.category.id}
                                    className="text-[9px] uppercase tracking-wider text-muted-foreground bg-muted px-1.5 py-0.5 rounded"
                                  >
                                    {c.category.name}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">{getStatusBadge(product.status)}</td>

                      {/* Variants & Stock */}
                      <td className="py-3 px-4">
                        <div className="space-y-1">
                          <div className="text-foreground font-medium">
                            {totalStock} units across {product.variants.length} variant
                            {product.variants.length > 1 ? "s" : ""}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {product.variants.map((v) => `${v.size} (${v.stockQuantity})`).join(", ")}
                          </div>
                        </div>
                      </td>

                      {/* Price Range */}
                      <td className="py-3 px-4 font-serif font-medium text-foreground">
                        {minPrice === maxPrice
                          ? formatPKR(minPrice)
                          : `${formatPKR(minPrice)} - ${formatPKR(maxPrice)}`}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {product.status === ProductStatus.ACTIVE && (
                            <Link
                              href={`/products/${product.slug}`}
                              target="_blank"
                              title="View on Storefront"
                              className="p-1.5 text-muted-foreground hover:text-gold-dark hover:bg-muted rounded transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          )}

                          <Link
                            href={`/admin/products/${product.id}/edit`}
                            title="Edit Product"
                            className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Link>

                          {product.status === ProductStatus.ARCHIVED ? (
                            <button
                              onClick={() => handleRestore(product.id, product.name)}
                              disabled={loadingId === product.id}
                              title="Restore to Active"
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded transition-colors disabled:opacity-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleArchive(product.id, product.name)}
                              disabled={loadingId === product.id}
                              title="Archive Product"
                              className="p-1.5 text-red-500 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
