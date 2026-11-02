# DATABASE ARCHITECTURE & MIGRATION GUIDE — AMEER PERFUMES

> **Database:** MariaDB 10.4+ / MySQL 8.0+
> **ORM:** Prisma 7 LTS
> **Primary Currency:** PKR (Rs.) — `DECIMAL(12,2)`

---

## 1. Overview & Connection Architecture

Ameer Perfumes uses **Prisma 7 LTS** configured with the native MariaDB driver adapter (`@prisma/adapter-mariadb`). In Prisma 7:
- The datasource connection URL has moved from `schema.prisma` to `prisma.config.ts`.
- The client instance uses the `@prisma/adapter-mariadb` driver adapter instantiated via connection settings in `src/lib/prisma.ts`.
- Database operations are executed through the `services/` layer using the singleton Prisma client.

---

## 2. Local vs. Production Connection Strategy

### Local Environment (Windows 11 / XAMPP MariaDB)

Local development connects to the local MariaDB server (port 3306):

```env
# .env (local development)
DATABASE_URL="mysql://root:@localhost:3306/ameer_perfumes"
```

1. Start MariaDB in XAMPP control panel.
2. Create database:
   ```sql
   CREATE DATABASE IF NOT EXISTS ameer_perfumes CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Run migrations and seed data:
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

### Production Environment (Hostinger Managed MariaDB)

In Hostinger Business Hosting:
1. Navigate to **hPanel -> Databases -> MySQL Databases**.
2. Create a new MariaDB database and user:
   - Database name: `u123456789_ameer_db`
   - Database user: `u123456789_ameer_user`
   - Password: `<secure-database-password>`
3. Set the environment variable in hPanel:
   ```env
   DATABASE_URL="mysql://u123456789_ameer_user:PASSWORD@localhost:3306/u123456789_ameer_db"
   ```
   *(Note: Hostinger Node.js applications and MariaDB instances typically reside on `localhost:3306` or a designated internal host like `127.0.0.1`. Never use public remote IP unless authorized in Remote MySQL).*
4. Run production migrations during the build/deployment pipeline:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```
   **Important:** Never run `prisma migrate dev` or `prisma db push` in production. Always use `prisma migrate deploy`.

---

## 3. Database Entity Model Catalog (23 Models)

| # | Entity | Table Name | Purpose | Key Relations |
|---|---|---|---|---|
| 1 | `User` | `users` | Customers, staff, managers, admins | Addresses, Orders, Cart, Wishlist, Reviews |
| 2 | `Account` | `accounts` | Auth.js account adapter | User (1:N) |
| 3 | `Session` | `sessions` | Auth.js session records | User (1:N) |
| 4 | `Address` | `addresses` | Customer shipping & billing addresses | User (1:N) |
| 5 | `Category` | `categories` | Fragrance hierarchies & collections | Parent/Child (Self 1:N), Products (M:N) |
| 6 | `ProductCategory` | `product_categories` | M:N junction table for products & categories | Product, Category |
| 7 | `Product` | `products` | Core perfume product catalog | Variants (1:N), Images (1:N), Reviews (1:N) |
| 8 | `ProductVariant` | `product_variants` | Size options (30ml, 50ml, 100ml) with SKU & stock | Product, OrderItems, CartItems, Movements |
| 9 | `ProductImage` | `product_images` | Cloudinary images with display ordering | Product (1:N) |
| 10 | `Cart` | `carts` | Server-persisted shopping carts | User (1:1), CartItems (1:N) |
| 11 | `CartItem` | `cart_items` | Variant quantities in active carts | Cart, ProductVariant |
| 12 | `Wishlist` | `wishlists` | Customer saved favorites | User (1:1), WishlistItems (1:N) |
| 13 | `WishlistItem` | `wishlist_items` | Individual favorited items | Wishlist, Product, Variant |
| 14 | `Order` | `orders` | Placed orders with statuses and pricing snapshots | User, OrderItems, Payments, Coupon |
| 15 | `OrderItem` | `order_items` | Immutable historical order item snapshots | Order, Variant (nullable on delete) |
| 16 | `Payment` | `payments` | Payment attempts and verification tracking | Order (1:N) |
| 17 | `Coupon` | `coupons` | Percentage & fixed discount codes with limits | Orders, CouponUsages |
| 18 | `CouponUsage` | `coupon_usages` | Customer coupon redemption audit log | Coupon, User, Order |
| 19 | `InventoryMovement`| `inventory_movements` | Stock adjustment audit trail (sales, returns, etc.) | ProductVariant, User (performedBy) |
| 20 | `Review` | `reviews` | Customer ratings (1-5) and testimonials | Product, User |
| 21 | `Banner` | `banners` | Editorial homepage promotional hero displays | Independent |
| 22 | `ShippingZone` | `shipping_zones` | Pakistani delivery regions & rates | Independent |
| 23 | `StoreSetting` | `store_settings` | Key-value store configuration | Independent |
| 24 | `AuditLog` | `audit_logs` | Admin action and security audit logging | User |

---

## 4. Key Business Logic Enforced in Database

### Financial Accuracy
- All currency values stored as `DECIMAL(12,2)` in MariaDB.
- Separate columns for `subtotal`, `discount_amount`, `shipping_fee`, and `total_amount`.
- Prevents floating point inaccuracies inherent to JavaScript `Number` types.

### Historical Order Integrity
- `OrderItem` snapshots the exact `product_name`, `variant_sku`, `variant_size`, and `unit_price` at the moment of purchase.
- If a product or variant is archived or price changed later, historical orders remain perfectly intact and accurate.

### Atomic Inventory Tracking
- Every stock change is mirrored in `InventoryMovement` recording `quantityChange`, `quantityAfter`, `type` (OPENING, SALE, RETURN, DAMAGE, ADJUSTMENT), and optional audit reason.

### Cascading & Deletion Strategy
- **Soft Deletes:** Products use status (`DRAFT`, `ACTIVE`, `ARCHIVED`), Users use `is_active`.
- **Restricted Foreign Keys:** Deleting a User who has placed orders is restricted (`onDelete: Restrict`) to preserve tax and financial compliance.
- **Cascading Records:** CartItems and WishlistItems are automatically cleaned up when parent is deleted.

---

## 5. Migration & Management Commands

```bash
# Validate schema syntax
npx prisma validate

# Create a new development migration
npx prisma migrate dev --name <migration_name>

# Apply pending migrations in production (Hostinger)
npx prisma migrate deploy

# Generate latest TypeScript Prisma Client types
npx prisma generate

# Seed sample development catalog & settings
npx prisma db seed

# Open graphical database browser
npx prisma studio
```
