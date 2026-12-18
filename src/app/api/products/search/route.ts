import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ProductStatus } from "@prisma/client";
import { matchAndRankProducts, sanitizeSearchQuery } from "@/lib/product-search";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = sanitizeSearchQuery(searchParams.get("q"));

    if (!query) {
      return NextResponse.json(
        { success: true, data: [] },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    // Fetch active catalog fields without SQL LIKE/contains to avoid MariaDB collation errors
    const activeProducts = await prisma.product.findMany({
      where: {
        status: ProductStatus.ACTIVE,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        brand: true,
        shortDescription: true,
        description: true,
        fragranceFamily: true,
        topNotes: true,
        middleNotes: true,
        baseNotes: true,
        isBestseller: true,
        isFeatured: true,
        createdAt: true,
        categories: {
          select: {
            category: {
              select: { name: true },
            },
          },
        },
        images: {
          select: { url: true },
          orderBy: { displayOrder: "asc" },
          take: 1,
        },
        variants: {
          select: { price: true, size: true },
          where: { isAvailable: true },
          orderBy: { price: "asc" },
          take: 3,
        },
      },
    });

    const matched = matchAndRankProducts(activeProducts, query).slice(0, 8);

    const results = matched.map((p) => {
      const lowestVariant = p.variants[0];
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        image:
          p.images[0]?.url ||
          "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=600&q=80",
        price: lowestVariant ? Number(lowestVariant.price) : 0,
        sizes: p.variants.map((v) => v.size),
      };
    });

    return NextResponse.json(
      { success: true, data: results },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Search API error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to perform fragrance search" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
