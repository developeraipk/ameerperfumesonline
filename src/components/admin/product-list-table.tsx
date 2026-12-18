"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { formatPKR } from "@/lib/format";
import { toast } from "sonner";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";
import {
  Search,
  Edit2,
  Archive,
  RotateCcw,
  ExternalLink,
  Package,
  Trash2,
} from "lucide-react";
import { ProductStatus } from "@prisma/client";

export interface AdminProductListItem {
  id: string;
  name: string;
  slug: string;
  status: ProductStatus;
  brand: string;
  images: { id: string; url: string; altText: string | null; isPrimary: boolean }[];
  variants: {
    id: string;
    sku: string;
    size: string;
    price: number | string | { toString(): string };
    stockQuantity: number;
    isAvailable: boolean;
  }[];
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
    if (
      !confirm(
        `Are you sure you want to archive "${name}"? It will be hidden from the public storefront.`
      )
    ) {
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

  const handleDeletePermanently = async (id: string, name: string) => {
    if (
      !confirm(
        `Are you sure you want to PERMANENTLY delete "${name}"?\n\nThis will completely remove this perfume formulation, all bottle variants, and images from the database.\n\nThis action CANNOT be undone.`
      )
    ) {
      return;
    }

    try {
      setLoadingId(id);
      const res = await fetch(`/api/admin/products/${id}?permanent=true`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to delete perfume");
      }

      toast.success(`"${name}" has been permanently deleted.`);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete perfume";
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
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            Active
          </span>
        );
      case ProductStatus.DRAFT:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700">
            Draft
          </span>
        );
      case ProductStatus.ARCHIVED:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-800">
            Archived
          </span>
        );
    }
  };

  return (
    <div className="space-y-4 font-sans text-neutral-900 dark:text-neutral-100">
      {/* Top Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-neutral-900 rounded-full border border-neutral-200 dark:border-neutral-800 self-start sm:self-auto overflow-x-auto max-w-full">
          {(["ALL", "ACTIVE", "DRAFT", "ARCHIVED"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3.5 py-1 text-xs font-medium rounded-full transition-colors cursor-pointer shrink-0 ${
                statusFilter === s
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-black shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white"
              }`}
            >
              {s === "ALL" ? "All Perfumes" : s.charAt(0) + s.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, SKU..."
            className="w-full h-10 pl-9.5 pr-3.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-full text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white transition"
          />
        </div>
      </div>

      {/* ================= DESKTOP TABLE VIEW (md and up) ================= */}
      <div className="hidden md:block bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#fafaf7] dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-500 font-medium">
              <tr>
                <th className="py-3.5 px-5">Fragrance</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Available Sizes</th>
                <th className="py-3.5 px-4">Price Range</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-neutral-400">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                      No perfumes found
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      Try adjusting your search criteria or add a new perfume formulation.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((product) => {
                  const primaryImage = product.images[0]?.url || "/images/placeholder.jpg";
                  const minPrice = Math.min(...product.variants.map((v) => Number(v.price)));
                  const maxPrice = Math.max(...product.variants.map((v) => Number(v.price)));

                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40 transition-colors"
                    >
                      {/* Thumbnail & Title */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3.5">
                          <div className="relative w-12 h-14 bg-[#f5f5f5] dark:bg-neutral-800 rounded-lg shrink-0 overflow-hidden border border-neutral-200 dark:border-neutral-700">
                            <Image
                              src={optimizeCloudinaryUrl(primaryImage, 160)}
                              alt={product.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/products/${product.id}/edit`}
                              className="font-medium text-neutral-900 dark:text-neutral-100 hover:underline block truncate"
                            >
                              {product.name}
                            </Link>
                            <span className="text-[11px] text-neutral-400 block truncate">
                              /{product.slug}
                            </span>
                            {product.categories.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {product.categories.map((c) => (
                                  <span
                                    key={c.category.id}
                                    className="text-[9.5px] text-neutral-500 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-full"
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
                      <td className="py-4 px-4">{getStatusBadge(product.status)}</td>

                      {/* Sizes */}
                      <td className="py-4 px-4">
                        <div className="flex flex-wrap gap-1">
                          {product.variants.map((v) => (
                            <span
                              key={v.id}
                              className="px-2 py-0.5 rounded-md text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700"
                            >
                              {v.size}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Price Range */}
                      <td className="py-4 px-4 font-medium text-neutral-900 dark:text-neutral-100">
                        {minPrice === maxPrice
                          ? formatPKR(minPrice)
                          : `${formatPKR(minPrice)} – ${formatPKR(maxPrice)}`}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/products/${product.slug}`}
                            target="_blank"
                            className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                            title="View in Storefront"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>

                          <Link
                            href={`/admin/products/${product.id}/edit`}
                            className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                            title="Edit Perfume"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Link>

                          {product.status !== ProductStatus.ACTIVE && (
                            <button
                              type="button"
                              onClick={() => handleRestore(product.id, product.name)}
                              disabled={loadingId === product.id}
                              className="p-1.5 rounded-full text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition cursor-pointer"
                              title={
                                product.status === ProductStatus.DRAFT
                                  ? "Publish / Activate Perfume"
                                  : "Restore to Active"
                              }
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {product.status !== ProductStatus.ARCHIVED && (
                            <button
                              type="button"
                              onClick={() => handleArchive(product.id, product.name)}
                              disabled={loadingId === product.id}
                              className="p-1.5 rounded-full text-neutral-400 hover:text-amber-600 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                              title="Archive Perfume"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Delete Permanently Button */}
                          <button
                            type="button"
                            onClick={() => handleDeletePermanently(product.id, product.name)}
                            disabled={loadingId === product.id}
                            className="p-1.5 rounded-full text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition cursor-pointer"
                            title="Delete Permanently"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* ================= MOBILE CARD VIEW (Phones & Small Tablets) ================= */}
      <div className="block md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-neutral-400">
            <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
              No perfumes found
            </p>
          </div>
        ) : (
          filtered.map((product) => {
            const primaryImage = product.images[0]?.url || "/images/placeholder.jpg";
            const minPrice = Math.min(...product.variants.map((v) => Number(v.price)));
            const maxPrice = Math.max(...product.variants.map((v) => Number(v.price)));

            return (
              <div
                key={product.id}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 space-y-3 shadow-xs"
              >
                <div className="flex items-start gap-3">
                  <div className="relative w-16 h-20 bg-[#f5f5f5] dark:bg-neutral-800 rounded-lg shrink-0 overflow-hidden border border-neutral-200 dark:border-neutral-700">
                    <Image
                      src={optimizeCloudinaryUrl(primaryImage, 200)}
                      alt={product.name}
                      fill
                      className="object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/admin/products/${product.id}/edit`}
                        className="font-medium text-sm text-neutral-900 dark:text-neutral-100 hover:underline truncate"
                      >
                        {product.name}
                      </Link>
                      {getStatusBadge(product.status)}
                    </div>

                    <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 mt-1">
                      {minPrice === maxPrice
                        ? formatPKR(minPrice)
                        : `${formatPKR(minPrice)} – ${formatPKR(maxPrice)}`}
                    </p>

                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      {product.variants.length} size
                      {product.variants.length > 1 ? "s" : ""} &middot;{" "}
                      {product.variants.map((v) => v.size).join(", ")}
                    </p>
                  </div>
                </div>

                {/* Actions row */}
                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-end gap-2">
                  <Link
                    href={`/products/${product.slug}`}
                    target="_blank"
                    className="h-8 px-3 rounded-full border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-600 dark:text-neutral-400 inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Store</span>
                  </Link>

                  <Link
                    href={`/admin/products/${product.id}/edit`}
                    className="h-8 px-4 rounded-full bg-neutral-900 hover:bg-black text-white dark:bg-white dark:text-black text-xs font-medium inline-flex items-center gap-1 shadow-xs"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </Link>

                  {product.status !== ProductStatus.ACTIVE && (
                    <button
                      type="button"
                      onClick={() => handleRestore(product.id, product.name)}
                      disabled={loadingId === product.id}
                      className="h-8 px-3 rounded-full border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-600 cursor-pointer"
                    >
                      {product.status === ProductStatus.DRAFT ? "Activate" : "Restore"}
                    </button>
                  )}

                  {product.status !== ProductStatus.ARCHIVED && (
                    <button
                      type="button"
                      onClick={() => handleArchive(product.id, product.name)}
                      disabled={loadingId === product.id}
                      className="h-8 px-3 rounded-full border border-neutral-200 dark:border-neutral-700 text-xs text-amber-600 cursor-pointer"
                    >
                      Archive
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeletePermanently(product.id, product.name)}
                    disabled={loadingId === product.id}
                    className="h-8 px-3 rounded-full border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
