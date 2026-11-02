import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/admin/product-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    select: { id: true, name: true, slug: true },
    orderBy: { displayOrder: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/products"
          className="p-2 border border-border hover:border-gold rounded-sm transition-colors text-muted-foreground hover:text-foreground"
          title="Back to Catalog"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="font-serif text-2xl font-medium tracking-tight text-foreground">
            New Fragrance Creation
          </h1>
          <p className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">
            Add a bespoke olfactory formulation with bottle sizes and initial inventory
          </p>
        </div>
      </div>

      <ProductForm categories={categories} />
    </div>
  );
}
