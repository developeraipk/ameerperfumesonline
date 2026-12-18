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
 * Normalizes text for case-, punctuation-, and hyphen-insensitive matching.
 */
function normalizeForMatch(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .toLowerCase()
    .replace(/[-_&/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface SearchableProduct {
  id: string;
  name: string;
  slug: string;
  brand?: string | null;
  shortDescription?: string | null;
  description?: string | null;
  fragranceFamily?: string | null;
  topNotes?: string | null;
  middleNotes?: string | null;
  baseNotes?: string | null;
  isBestseller?: boolean;
  isFeatured?: boolean;
  createdAt?: Date | string;
  categories?: Array<{ category: { name: string } }>;
}

/**
 * Filters and relevance-ranks products in memory without using SQL LIKE/contains,
 * avoiding MariaDB collation and prepared-statement failures across hosting environments.
 */
export function matchAndRankProducts<T extends SearchableProduct>(
  products: T[],
  rawQuery: string | undefined | null
): T[] {
  const normalizedQuery = normalizeForMatch(sanitizeSearchQuery(rawQuery));
  if (!normalizedQuery) return [];

  const terms = normalizedQuery
    .split(" ")
    .filter((t) => t.length > 0)
    .slice(0, 5);

  if (terms.length === 0) return [];

  const scored: Array<{ product: T; score: number; createdAtMs: number }> = [];

  for (const product of products) {
    const name = normalizeForMatch(product.name);
    const slug = normalizeForMatch(product.slug);
    const brand = normalizeForMatch(product.brand);
    const shortDesc = normalizeForMatch(product.shortDescription);
    const desc = normalizeForMatch(product.description);
    const notes = normalizeForMatch(
      [
        product.fragranceFamily,
        product.topNotes,
        product.middleNotes,
        product.baseNotes,
      ]
        .filter(Boolean)
        .join(" ")
    );
    const categoryNames = normalizeForMatch(
      (product.categories || []).map((c) => c.category.name).join(" ")
    );

    const combined = `${name} ${slug} ${brand} ${shortDesc} ${desc} ${notes} ${categoryNames}`;

    // Every word in the search query must appear somewhere in the product
    if (!terms.every((term) => combined.includes(term))) {
      continue;
    }

    let score = 0;
    if (name === normalizedQuery) score += 1000;
    else if (name.startsWith(normalizedQuery)) score += 500;
    else if (name.includes(normalizedQuery)) score += 250;

    for (const term of terms) {
      if (name.includes(term)) score += 100;
      if (slug.includes(term) || categoryNames.includes(term)) score += 40;
      if (shortDesc.includes(term) || notes.includes(term)) score += 25;
      if (desc.includes(term) || brand.includes(term)) score += 10;
    }

    if (product.isBestseller) score += 15;
    if (product.isFeatured) score += 10;

    const createdAtMs = product.createdAt
      ? new Date(product.createdAt).getTime()
      : 0;

    scored.push({ product, score, createdAtMs });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.createdAtMs - a.createdAtMs;
  });

  return scored.map((entry) => entry.product);
}
