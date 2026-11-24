import { prisma } from "@/lib/prisma";
import { assertAdminPageAccess } from "@/lib/auth-utils";
import { ProductForm } from "@/components/admin/product-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await assertAdminPageAccess();

  const categories = await prisma.category.findMany({
    where: { isActive: true },
    select: { id: true, name: true, slug: true },
    orderBy: { displayOrder: "asc" },
  });

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex items-center gap-3 pb-1">
        <Link
          href="/admin/products"
          className="p-2 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors text-neutral-600 dark:text-neutral-400"
          title="Back to Catalog"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Add New Perfume
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Configure formulation details, bottle sizes, pricing, and media gallery.
          </p>
        </div>
      </div>

      <ProductForm categories={categories} />
    </div>
  );
}
