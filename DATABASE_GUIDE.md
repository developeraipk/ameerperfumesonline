# DATABASE_GUIDE.md — MariaDB Architecture & Operations Manual

> **Project:** Ameer Perfumes  
> **Database Engine:** MariaDB 10.11+ / MySQL 8.0+ Compatible  
> **ORM:** Prisma 7 LTS (`@prisma/adapter-mariadb` / `@prisma/client`)  
> **Primary Currency:** PKR (`DECIMAL(12,2)`)  
> **Updated:** 2026-11-02  

---

## 1. Database Architecture & Design Principles

The database schema (`prisma/schema.prisma`) is structured for luxury e-commerce operations in Pakistan, emphasizing:

1. **Strict Financial Precision:** All monetary amounts (`subtotal`, `discountAmount`, `shippingFee`, `totalAmount`, `unitPrice`, `price`, `compareAtPrice`) utilize `DECIMAL(12,2)`. Floating-point types are strictly forbidden.
2. **Historical Snapshot Integrity:** The `OrderItem` table stores immutable historical records of product names, variant SKUs, sizes, and purchase prices. Subsequent price or product updates do not alter historical orders.
3. **Atomic Inventory Ledger:** Stock modifications are tracked through `InventoryMovement` with audit classifications (`OPENING`, `SALE`, `CANCELLATION`, `RETURN`, `ADJUSTMENT_MANUAL`, `RECEIPT_SUPPLIER`).
4. **Soft Deletion & Role Preservation:** Customer profiles, orders, and products maintain lifecycle flags (`isActive`, `status = ARCHIVED`, `orderStatus = CANCELLED`) to preserve referential integrity and reporting accuracy.

---

## 2. Entity Relational Matrix (Core 23 Models)

```
[User] <----+ (1:N) --- [Order] <----+ (1:N) --- [OrderItem]
            |                        +-- (1:N) --- [Payment]
            +-- (1:N) --- [Address]  +-- (1:N) --- [CouponUsage]
            +-- (1:N) --- [Review]
            +-- (1:N) --- [AuditLog]

[Product] <----+ (1:N) --- [ProductVariant] <----+ (1:N) --- [InventoryMovement]
               +-- (1:N) --- [ProductImage]      +-- (1:N) --- [OrderItem]
               +-- (M:N) --- [Category]

[Coupon] <----+ (1:N) --- [CouponUsage]
              +-- (1:N) --- [Order]

[ShippingZone] ---- (1:N) Regional Delivery Rules
[StoreSetting] ---- Key-Value Global Configurations
```

---

## 3. MariaDB Connection Management

### Local Development (XAMPP / MariaDB)

```env
DATABASE_URL="mysql://root:@127.0.0.1:3306/ameer_perfumes"
```

### Production (Hostinger Business Hosting)

```env
DATABASE_URL="mysql://u123456789_admin:YourStrongPassword@127.0.0.1:3306/u123456789_ameer?connection_limit=10&pool_timeout=20"
```

- **Singleton Pattern:** Defined in `src/lib/prisma.ts` with global caching in development to prevent connection exhaustion.
- **Connection Limit:** Limited to 10–15 connections to stay within Hostinger's standard cPanel/hPanel MySQL pool limits.

---

## 4. Migration & Seeding Runbook

### 4.1. Local Development Migrations

```bash
# Create a new migration after editing schema.prisma
npx prisma migrate dev --name your_migration_name

# Generate Prisma Client types
npx prisma generate
```

### 4.2. Production Migrations

```bash
# Always use deploy in production — never run migrate dev or db push
npx prisma migrate deploy
```

### 4.3. Database Seeding

Populate categories, luxury products, variant sizes (30ml, 50ml, 100ml), coupons, and shipping zones:

```bash
npx tsx prisma/seed.ts
```

### 4.4. First Admin Provisioning

```bash
npx tsx scripts/setup-admin.ts
```
