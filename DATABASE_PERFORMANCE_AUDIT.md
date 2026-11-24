# AMEER PERFUMES — COMPLETE DATABASE PERFORMANCE AUDIT
**Date:** November 4, 2026  
**Auditor:** Senior Database Performance Engineer & MariaDB / Prisma Specialist  
**Target Environment:** Hostinger Business Hosting (Node.js + MariaDB / MySQL Compatible)  
**Status:** Audit Completed — Ready for Optimization Implementation  

---

## 1. Executive Summary & Stack Discovery

An exhaustive audit of the Ameer Perfumes database architecture, Prisma ORM queries, data types, connection parameters, and application service patterns was performed.

### System & Environment Baseline
* **Next.js Version:** `16.4.3` (App Router, Turbopack, React 19.3.0)
* **Prisma ORM Version:** `7.10.1`
* **Prisma MariaDB Driver Adapter:** `@prisma/adapter-mariadb` + `mariadb` driver (`3.5.4`)
* **Database Engine & Version:** `10.4.32-MariaDB` (Binary distribution, default storage engine: `InnoDB`)
* **Total Tables:** 25 user and migration tables
* **Target Hosting Constraints:** Hostinger Business Node.js hosting with shared MariaDB connection caps (typically 30–50 max concurrent connections per account, 120s timeout limit).

---

## 2. Table-by-Table Architectural & Schema Audit

| Model / Table | Primary Key | Foreign Keys | Redundant / Duplicate Indexes | Missing Critical Indexes | Inefficient Query Patterns | Severity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`User` (`users`)** | `id` (cuid) | None | `users_email_idx` is redundant with unique `users_email_key` | None | Over-fetching user details in session & auth | **Medium** |
| **`Category` (`categories`)** | `id` (cuid) | `parent_id` -> `categories(id)` | `categories_slug_idx` is redundant with unique `categories_slug_key` | `[isActive, displayOrder]` exists | No server-side caching; full scan on every `/shop` request | **Medium** |
| **`Product` (`products`)** | `id` (cuid) | None | `products_slug_idx` is redundant with unique `products_slug_key` | Missing `[status, isFeatured, createdAt]`, `[status, isBestseller, createdAt]`, `[status, gender, createdAt]`, `[status, fragranceFamily]` | Fetches heavy `@db.Text` `description` for product cards; double execution in `generateMetadata` + page component | **CRITICAL** |
| **`ProductVariant` (`product_variants`)** | `id` (cuid) | `product_id` -> `products(id)` | `product_variants_sku_idx` is redundant with unique `product_variants_sku_key` | Missing `[productId, isAvailable, price]`, `[isAvailable, stockQuantity]` | In-memory sorting for price filters; non-atomic read-then-write stock decrement | **CRITICAL** |
| **`ProductImage` (`product_images`)** | `id` (cuid) | `product_id` -> `products(id)` | None | Missing `[productId, isPrimary, displayOrder]` | Unnecessary secondary images fetched on listing pages | **High** |
| **`Order` (`orders`)** | `id` (cuid) | `user_id` -> `users(id)`, `coupon_id` -> `coupons(id)` | `orders_order_number_idx` is redundant with unique `orders_order_number_key` | Missing `[userId, createdAt]`, `[status, createdAt]` | Sequential scans on customer order history; lack of composite index for status-filtered reports | **High** |
| **`OrderItem` (`order_items`)** | `id` (cuid) | `order_id` -> `orders(id)`, `variant_id` -> `product_variants(id)` | None | Single `[orderId]` is present | No issues found; uses snapshot pricing properly | **Low** |
| **`Cart` (`carts`)** | `id` (cuid) | `user_id` -> `users(id)` | Both `carts_user_id_idx` and `carts_session_id_idx` are redundant with unique keys | None | None | **Low** |
| **`Wishlist` (`wishlists`)** | `id` (cuid) | `user_id` -> `users(id)` | `wishlists_user_id_idx` is redundant with unique `wishlists_user_id_key` | None | None | **Low** |
| **`Coupon` (`coupons`)** | `id` (cuid) | None | `coupons_code_idx` is redundant with unique `coupons_code_key` | `[isActive, expiresAt]` exists | None | **Low** |
| **`CouponUsage` (`coupon_usages`)** | `id` (cuid) | `coupon_id`, `user_id`, `order_id` | None | Missing composite `[couponId, userId]` for fast per-user limit check | `count({ where: { couponId, userId } })` uses two separate indexes | **Medium** |
| **`InventoryMovement` (`inventory_movements`)** | `id` (cuid) | `variant_id`, `performed_by_id` | None | Missing composite `[variantId, createdAt]` | Timeline lookup requires filesort | **Medium** |
| **`Review` (`reviews`)** | `id` (cuid) | `product_id`, `user_id` | None | Missing composite `[productId, isApproved, createdAt]` | PDP review queries scan `product_id` then filter `is_approved` and filesort `created_at` | **High** |
| **`StoreSetting` (`store_settings`)** | `id` (cuid) | None | `store_settings_key_idx` is redundant with unique `store_settings_key_key` | None | Querying DB for static settings on every checkout quote | **Medium** |

---

## 3. Detailed Identification of Key Bottlenecks

### Bottleneck 1: Redundant & Duplicate Secondary B-Tree Indexes
* **Affected Tables:** `users`, `products`, `categories`, `product_variants`, `coupons`, `orders`, `carts`, `wishlists`, `store_settings`.
* **Technical Cause:** In MySQL / MariaDB, an `@unique` constraint automatically provisions a backing B-Tree index. The Prisma schema additionally defines `@@index([slug])`, `@@index([email])`, `@@index([sku])`, `@@index([orderNumber])`, etc.
* **Performance Impact:** Every `INSERT`, `UPDATE`, and `DELETE` on these tables updates two identical B-Tree indexes. This doubles index page writes, bloats InnoDB buffer pool memory, and fragments table space.
* **Recommendation:** Remove the redundant `@@index` declarations from Prisma schema where `@unique` already creates the index.

### Bottleneck 2: Missing Composite Indexes on High-Frequency Read Queries
* **Affected Queries:**
  1. Homepage Top 5 Bestsellers: `WHERE status = 'ACTIVE' AND is_bestseller = 1 ORDER BY created_at DESC`
  2. Featured Products Showcase: `WHERE status = 'ACTIVE' AND is_featured = 1 ORDER BY created_at DESC`
  3. Catalog Gender Browsing: `WHERE status = 'ACTIVE' AND gender = ? ORDER BY created_at DESC`
  4. Customer Order History: `WHERE user_id = ? ORDER BY created_at DESC`
  5. Admin Order Processing: `WHERE status = ? ORDER BY created_at DESC`
  6. Approved Product Reviews: `WHERE product_id = ? AND is_approved = 1 ORDER BY created_at DESC`
* **Performance Impact:** MariaDB performs index condition pushdown or index merges on single columns, followed by an in-memory or on-disk `filesort` for `ORDER BY created_at DESC`.
* **Recommendation:** Implement composite covering B-Tree indexes matching equality-then-range/sort criteria:
  - `Product`: `@@index([status, isBestseller, createdAt])`
  - `Product`: `@@index([status, isFeatured, createdAt])`
  - `Product`: `@@index([status, gender, createdAt])`
  - `ProductVariant`: `@@index([productId, isAvailable, price])`
  - `Order`: `@@index([userId, createdAt])`
  - `Order`: `@@index([status, createdAt])`
  - `Review`: `@@index([productId, isApproved, createdAt])`
  - `InventoryMovement`: `@@index([variantId, createdAt])`

### Bottleneck 3: Price Filtering & Sorting In-Memory Array Bug
* **Affected File:** [`src/services/product-service.ts`](file:///c:/xamp/htdocs/Ameer%20Perfumes/src/services/product-service.ts#L249-L253)
* **Technical Cause:** In `getProducts()`, when `sortBy === 'price-asc'` or `'price-desc'`, the database query paginates by `createdAt: 'desc'`, and JavaScript sorts *only* the returned 12 items:
  ```typescript
  if (sortBy === "price-asc") {
    items.sort((a, b) => Number(a.variants[0]?.price || 0) - Number(b.variants[0]?.price || 0));
  }
  ```
* **Performance & Data Impact:** High severity bug. Page 1 returns the newest 12 items sorted by price, but items that are actually cheaper on page 2 or page 3 are omitted.
* **Recommendation:** Implement proper database-level relational ordering or dedicated minimum variant price aggregation so pagination and sorting remain authoritatively database-driven.

### Bottleneck 4: Duplicate SSR Database Queries in Product Details
* **Affected File:** [`src/app/(store)/products/[slug]/page.tsx`](file:///c:/xamp/htdocs/Ameer%20Perfumes/src/app/(store)/products/[slug]/page.tsx#L13-L35)
* **Technical Cause:** `generateMetadata()` calls `ProductService.getProductBySlug(slug)`. The page component `ProductDetailPage()` immediately calls `ProductService.getProductBySlug(slug)` a second time during the exact same SSR render pass.
* **Performance Impact:** Doubles database connection checkouts, query parsing, and network latency for every PDP visit.
* **Recommendation:** Wrap `ProductService.getProductBySlug` with React's `cache()` memoization utility so that within a single render cycle, the second execution is an instantaneous 0ms memory cache hit.

### Bottleneck 5: Non-Atomic Stock Decrement Race Condition in Checkout
* **Affected File:** [`src/services/order-service.ts`](file:///c:/xamp/htdocs/Ameer%20Perfumes/src/services/order-service.ts#L282-L304)
* **Technical Cause:** Order stock deduction reads stock via `tx.productVariant.findUnique()`, computes `newStock = variant.stockQuantity - item.quantity` in Node.js memory, and issues `tx.productVariant.update({ data: { stockQuantity: newStock } })`. Under MariaDB's default `REPEATABLE READ`, non-locking SELECTs do not block concurrent reads, allowing lost updates under high concurrency.
* **Performance & Integrity Impact:** Potential overselling when multiple customers buy the last bottle at the same time.
* **Recommendation:** Use atomic conditional decrement:
  ```typescript
  const updated = await tx.productVariant.updateMany({
    where: { id: item.variantId, stockQuantity: { gte: item.quantity }, isAvailable: true },
    data: { stockQuantity: { decrement: item.quantity } }
  });
  if (updated.count === 0) throw new BadRequestError("Insufficient stock.");
  ```
  This guarantees immediate InnoDB exclusive row locks and eliminates overselling without application-level race conditions.

### Bottleneck 6: Over-Fetching Heavy Text Columns on Product Listings
* **Affected Files:** [`src/services/product-service.ts`](file:///c:/xamp/htdocs/Ameer%20Perfumes/src/services/product-service.ts), [`src/app/(store)/page.tsx`](file:///c:/xamp/htdocs/Ameer%20Perfumes/src/app/(store)/page.tsx)
* **Technical Cause:** `findMany()` queries fetch the entire product model, including `@db.Text` `description` (thousands of characters of rich perfume storytelling), `shortDescription`, `seoDescription`, notes, and all associated images.
* **Performance Impact:** Significant memory and network throughput waste between MariaDB and the Node.js process. Product card UI only needs `id`, `name`, `slug`, `brand`, primary image, and lowest variant price.
* **Recommendation:** Introduce lightweight card projection selects for catalog listings, homepage bestsellers, and search suggestions.

### Bottleneck 7: Dashboard Aggregations Fetching Entire Tables into Memory
* **Affected File:** [`src/services/admin-service.ts`](file:///c:/xamp/htdocs/Ameer%20Perfumes/src/services/admin-service.ts#L30-L70)
* **Technical Cause:**
  1. Executes 7 separate `prisma.order.count()` queries concurrently instead of a single `groupBy({ by: ['status'] })`.
  2. Calls `prisma.order.findMany()` on all valid orders in the table to sum sales metrics in JavaScript memory.
* **Performance Impact:** At 10,000+ orders, this query will exhaust Node.js memory and trigger Hostinger process kills.
* **Recommendation:** Replace memory iteration with `prisma.order.aggregate({ _sum: { totalAmount: true } })` and `prisma.order.groupBy({ by: ['status'] })`.

### Bottleneck 8: Uncached Static Lookup Tables
* **Affected Tables:** `categories`, `store_settings`, `shipping_zones`
* **Technical Cause:** Every shop page visit, checkout calculation, and navigation menu query queries the database for active categories and shipping zones.
* **Recommendation:** Cache active categories, shipping zones, and store settings using Next.js `unstable_cache` with tag-based on-demand invalidation (`revalidateTag('categories')`, `revalidateTag('store-settings')`).

### Bottleneck 9: Database Connection Pool Sizing for Hostinger
* **Affected File:** [`src/lib/prisma.ts`](file:///c:/xamp/htdocs/Ameer%20Perfumes/src/lib/prisma.ts)
* **Technical Cause:** Default connection pool settings are unbounded or default to driver defaults, which can trigger `ER_USER_LIMIT_REACHED` on Hostinger Business hosting (capped at 30–50 connections).
* **Recommendation:** Configure explicit pool limits (`connectionLimit: 10`, `connectTimeout: 10000`, `acquireTimeout: 10000`) through the `PrismaMariaDb` adapter.

---

## 4. Prioritized Optimization Roadmap

1. **Schema & Index Clean-up (Migration):**
   - Eliminate 9 duplicate/redundant indexes.
   - Add 8 high-impact composite indexes for products, variants, orders, reviews, and inventory.
2. **Checkout Concurrency Hardening:**
   - Implement atomic conditional stock decrement (`stockQuantity: { decrement: Q }, where: { stockQuantity: { gte: Q } }`).
3. **Query Projection & React Cache:**
   - Add React `cache()` to PDP lookups (`getProductBySlug`).
   - Use lean field selection for catalog cards and search queries.
4. **Admin Service Aggregations:**
   - Consolidate dashboard counts into a single `groupBy` and push revenue sums to database engine `_sum`.
5. **Caching Layer:**
   - Add tag-based caching for static lookups (`categories`, `shipping_zones`).
6. **Connection Pool Optimization:**
   - Configure Hostinger-friendly pool limits in `src/lib/prisma.ts`.

---
*End of Audit. Proceeding to Step 3: Implementation of optimizations.*
