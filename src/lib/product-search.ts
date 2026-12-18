import type { Prisma } from "@prisma/client";

/**
 * Normalizes a raw user search query by stripping control characters,
 * collapsing whitespace, and capping length.
 */
export function sanitizeSearchQuery(rawQuery: string | undefined | null): string {
  if (!rawQuery) return "";
  return rawQuery
    .replace(/[\x00-\x1F\x7F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

/**
 * Builds a Prisma MySQL-compatible search filter that matches multi-word queries
 * across perfume names, slugs, brands, descriptions, fragrance notes, and categories.
 * Every whitespace-separated term must match at least one searchable field.
 */
export function buildProductSearchWhere(
  rawQuery: string | undefined | null
): Prisma.ProductWhereInput | null {
  const cleaned = sanitizeSearchQuery(rawQuery);
  if (!cleaned) return null;

  const terms = cleaned
    .split(" ")
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .slice(0, 5);

  if (terms.length === 0) return null;

  const termConditions: Prisma.ProductWhereInput[] = terms.map((term) => ({
    OR: [
      { name: { contains: term } },
      { slug: { contains: term } },
      { brand: { contains: term } },
      { shortDescription: { contains: term } },
      { description: { contains: term } },
      { fragranceFamily: { contains: term } },
      { topNotes: { contains: term } },
      { middleNotes: { contains: term } },
      { baseNotes: { contains: term } },
      { extraNotes: { contains: term } },
      {
        categories: {
          some: {
            category: {
              name: { contains: term },
            },
          },
        },
      },
    ],
  }));

  if (termConditions.length === 1) {
    return termConditions[0];
  }

  return { AND: termConditions };
}
