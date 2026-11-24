import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { assertAdminPageAccess } from "@/lib/auth-utils";
import { ProductForm } from "@/components/admin/product-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: EditProductPageProps) {
  await assertAdminPageAccess();

  const { id } = await params;

  const [product, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { displayOrder: "asc" } },
        variants: { orderBy: { price: "asc" } },
        categories: { select: { categoryId: true } },
      },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true },
      orderBy: { displayOrder: "asc" },
    }),
  ]);

  if (!product) {
    notFound();
  }

  // Format initial data for the form
  const formattedProduct = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    shortDescription: product.shortDescription,
    description: product.description,
    brand: product.brand,
    gender: product.gender,
    status: product.status,
    isFeatured: product.isFeatured,
    isBestseller: product.isBestseller,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    categories: product.categories,
    variants: product.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      size: v.size,
      price: Number(v.price),
      compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
      stockQuantity: v.stockQuantity,
      isAvailable: v.isAvailable,
    })),
    images: product.images.map((img) => ({
      id: img.id,
      publicId: img.publicId,
      url: img.url,
      altText: img.altText,
      isPrimary: img.isPrimary,
      displayOrder: img.displayOrder,
    })),
  };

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
            Edit Perfume: {product.name}
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Modify olfactory profile, pricing, bottle sizes, and inventory allocations.
          </p>
        </div>
      </div>

      <ProductForm initialData={formattedProduct} categories={categories} />
    </div>
  );
}
