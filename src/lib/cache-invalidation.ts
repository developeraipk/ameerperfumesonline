import { revalidatePath, revalidateTag } from "next/cache";

/**
 * Invalidates storefront catalog pages and cached category counts immediately
 * when products, categories, or stock levels change in the admin panel.
 */
export function invalidateCatalogCaches(productSlug?: string) {
  revalidateTag("categories", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/sitemap.xml");
  revalidatePath("/products/[slug]", "page");
  if (productSlug) {
    revalidatePath(`/products/${productSlug}`);
  }
}

/**
 * Invalidates storefront settings caches immediately when store settings change.
 */
export function invalidateStorefrontCaches(key: string) {
  revalidateTag("store-settings", { expire: 0 });
  if (key === "hero_slides") {
    revalidateTag("hero-slides", { expire: 0 });
  } else if (key === "gender_collections") {
    revalidateTag("gender-collections", { expire: 0 });
  } else if (
    key.startsWith("announcement_bar") ||
    key.startsWith("free_delivery_nationwide")
  ) {
    revalidateTag("announcement-bar", { expire: 0 });
  } else if (key.startsWith("promo_popup")) {
    revalidateTag("promo-popup", { expire: 0 });
  } else if (key === "testimonials_settings") {
    revalidateTag("testimonials", { expire: 0 });
    revalidatePath("/products/[slug]", "page");
    revalidatePath("/checkout/confirmation");
  }
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/contact");
  revalidatePath("/about");
  revalidatePath("/checkout");
  revalidatePath("/checkout/confirmation");
  revalidatePath("/api/settings/public");
}
