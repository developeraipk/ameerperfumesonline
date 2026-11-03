import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ProductStatus } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q")?.trim() || "";

    if (!query || query.length < 1) {
      return NextResponse.json({ success: true, data: [] });
    }

    const products = await prisma.product.findMany({
      where: {
        status: ProductStatus.ACTIVE,
        OR: [
          { name: { contains: query } },
          { brand: { contains: query } },
          { fragranceFamily: { contains: query } },
          { shortDescription: { contains: query } },
          { topNotes: { contains: query } },
          { middleNotes: { contains: query } },
          { baseNotes: { contains: query } },
        ],
      },
      include: {
        images: {
          orderBy: { displayOrder: "asc" },
          take: 1,
        },
        variants: {
          where: { isAvailable: true },
          orderBy: { price: "asc" },
          take: 3,
        },
      },
      take: 6,
    });

    const results = products.map((p) => {
      const lowestVariant = p.variants[0];
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        fragranceFamily: p.fragranceFamily,
        image: p.images[0]?.url || "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=600&q=80",
        price: lowestVariant ? Number(lowestVariant.price) : 0,
        sizes: p.variants.map((v) => v.size),
      };
    });

    return NextResponse.json({ success: true, data: results });
  } catch (error) {
    console.error("Search API error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to perform fragrance search" },
      { status: 500 }
    );
  }
}
