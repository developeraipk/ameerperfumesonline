# AMEER PERFUMES — PROJECT BLUEPRINT

> **Document version:** 1.0
> **Created:** 2026-11-02
> **Status:** Phase 0 — Planning Complete

---

## 1. Project Overview

**Ameer Perfumes** is a full-stack luxury perfume e-commerce platform targeting the Pakistani market. It provides a premium customer storefront, product catalog with variant-level inventory, a complete checkout and order management system, and an administrative dashboard — all built as a single Next.js application.

### Business Goals

- Sell luxury fragrances online to customers across Pakistan.
- Provide a premium, editorial-quality shopping experience.
- Support Pakistani payment methods (COD, bank transfer, Easypaisa, JazzCash).
- Manage products, inventory, orders, and customers from an admin dashboard.
- Operate securely with role-based access control.

---

## 2. Technology Stack

| Layer | Technology | Version (Pinned) | Purpose |
|---|---|---|---|
| **Framework** | Next.js (App Router) | 16.x (latest stable) | Full-stack React framework |
| **Language** | TypeScript | 5.x | Type safety |
| **Styling** | Tailwind CSS | 4.x | Utility-first CSS |
| **UI Components** | shadcn/ui | Latest | Accessible component primitives |
| **Database** | MariaDB / MySQL | Hostinger-provided | Persistent relational data |
| **ORM** | Prisma | 7.x LTS (stable) | Database access and migrations |
| **Authentication** | Auth.js (NextAuth v5) | 5.x | Credentials-based auth with JWT |
| **Validation** | Zod | 3.x | Schema validation |
| **Forms** | React Hook Form | 7.x | Performant form handling |
| **Client State** | Zustand | 5.x | Lightweight client-side stores |
| **Icons** | Lucide React | Latest | Icon library |
| **Toasts** | Sonner | Latest | Toast notifications |
| **Image Storage** | Cloudinary | SDK v2 | Product image hosting and CDN |
| **Bundler** | Turbopack | Built-in (Next.js 16) | Development and production builds |

### Version Decisions

- **Prisma 7 LTS** chosen over Prisma 8 RC because Prisma 8 is still in release candidate phase. Production e-commerce requires a stable, well-documented ORM. Migration to Prisma 8 can happen after its GA release.
- **Next.js 16** is stable and current. Turbopack is the default bundler. The `proxy.ts` middleware rename and async `params`/`searchParams` patterns will be followed.
- **Auth.js v5** (next-auth@5) is the current stable release for Next.js App Router with Credentials provider + JWT sessions.

### Explicitly Excluded

The following technologies will **not** be used unless a specific requirement justifies it and the project owner approves:

- Express.js
- Supabase
- Firebase
- MongoDB
- Redis
- Microservices architecture
- Docker (development)
- GraphQL

---

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                    Next.js 16 App                    │
│                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────┐ │
│  │  (store)      │  │  (auth)      │  │  admin/    │ │
│  │  Public       │  │  Login       │  │  Dashboard │ │
│  │  Storefront   │  │  Register    │  │  Products  │ │
│  │  Shop         │  │  Reset       │  │  Orders    │ │
│  │  Product      │  │              │  │  Inventory │ │
│  │  Cart         │  │              │  │  Customers │ │
│  │  Checkout     │  │              │  │  Settings  │ │
│  └──────────────┘  └──────────────┘  └────────────┘ │
│                                                      │
│  ┌──────────────────────────────────────────────────┐│
│  │              API Route Handlers                   ││
│  │  /api/auth/*  /api/products/*  /api/orders/*     ││
│  │  /api/cart/*  /api/admin/*     /api/upload/*     ││
│  └──────────────────────────────────────────────────┘│
│                                                      │
│  ┌──────────────────────────────────────────────────┐│
│  │              Services Layer                       ││
│  │  ProductService  OrderService  CartService       ││
│  │  UserService     CouponService InventoryService  ││
│  └──────────────────────────────────────────────────┘│
│                                                      │
│  ┌──────────────────────────────────────────────────┐│
│  │              Prisma ORM (MySQL provider)          ││
│  └──────────────────────────────────────────────────┘│
│                        │                              │
└────────────────────────│──────────────────────────────┘
                         │
              ┌──────────▼──────────┐
              │   MariaDB / MySQL   │
              │   (Hostinger)       │
              └─────────────────────┘
                         
              ┌─────────────────────┐
              │     Cloudinary      │
              │   (Image CDN)       │
              └─────────────────────┘
```

### Request Flow

1. **Browser** → Next.js App Router (React Server Components + Client Components)
2. **Server Components** → Services Layer → Prisma → MariaDB
3. **Client Components** → API Route Handlers → Services Layer → Prisma → MariaDB
4. **Image Uploads** → Signed upload → Cloudinary → URL stored via Prisma
5. **Authentication** → Auth.js → JWT token → Session verification on every protected request

### Route Groups

| Group | Purpose | Access |
|---|---|---|
| `(store)` | Public storefront | Everyone |
| `(auth)` | Login, register, password reset | Unauthenticated users |
| `admin` | Admin dashboard and management | ADMIN, MANAGER, STAFF roles |
| `api` | REST API endpoints | Varies by endpoint |

---

## 4. Database Design Summary

### Core Entities

- **User** — Customers and staff with role-based access
- **Product** — Perfume products with slug-based URLs
- **ProductVariant** — Size/price/SKU combinations (30ml, 50ml, 100ml)
- **ProductImage** — Multiple images per product via Cloudinary
- **Category** — Product categorization
- **Cart / CartItem** — Server-persisted shopping carts
- **Wishlist / WishlistItem** — Customer wishlists
- **Order / OrderItem** — Orders with historical price snapshots
- **Payment** — Payment records with method and status tracking
- **Coupon / CouponUsage** — Discount codes with limits
- **InventoryMovement** — Stock change audit trail
- **Review** — Customer product reviews
- **Address** — Customer shipping/billing addresses
- **Banner** — Homepage promotional banners
- **ShippingZone** — Regional shipping rates
- **StoreSetting** — Key-value store configuration
- **AuditLog** — Administrative action logging

### Financial Rules

- All PKR amounts stored as `DECIMAL(12,2)`
- No floating-point arithmetic for financial calculations
- Orders store subtotal, discount, shipping, and total separately
- Order items snapshot prices at time of purchase

---

## 5. Authentication Architecture

- **Auth.js v5** with Credentials provider
- **JWT session strategy** (required for Credentials provider)
- **Argon2id** password hashing (or bcrypt if Argon2 has native compilation issues on Hostinger)
- Custom registration API (Auth.js Credentials does not handle registration)
- Role stored in database, injected into JWT via callbacks
- Server-side role verification on every protected request

### Roles

| Role | Permissions |
|---|---|
| CUSTOMER | Browse, purchase, manage own account |
| STAFF | View orders, basic inventory operations |
| MANAGER | Manage products, orders, inventory, coupons |
| ADMIN | Full access including user management and settings |

---

## 6. Hosting & Deployment

### Target: Hostinger Business Node.js Hosting

**Key constraints:**
- 120-second request timeout
- Idle process termination (scale-to-zero)
- No persistent WebSockets or background workers
- Standard `npm run build` / `npm run start` deployment
- MariaDB database provided via hPanel
- No Docker support on managed hosting

### Deployment Strategy

1. Push code to GitHub
2. Connect repository to Hostinger via Git deployment or ZIP upload
3. Set environment variables in hPanel
4. Run `npx prisma generate` and `npx prisma migrate deploy` during build
5. `npm run build` → `npm run start`
6. Use `output: "standalone"` only if Hostinger's entry point can be configured; otherwise use standard `next start`

### Database Connection

- **Development:** Local MariaDB/MySQL instance
- **Production:** Hostinger-provided MariaDB (connection string via `DATABASE_URL` environment variable)
- Use `prisma migrate dev` locally; `prisma migrate deploy` in production

---

## 7. Security Principles

1. Never trust client-submitted prices, roles, or payment statuses
2. Validate all inputs with Zod on the server
3. Hash passwords with Argon2id; never store or return plaintext/hashes in responses
4. Verify JWT session and database-backed role on every protected endpoint
5. Use Prisma parameterized queries (no raw SQL injection)
6. Sign Cloudinary uploads server-side; never expose API secret
7. Use database transactions for order creation and inventory updates
8. Implement idempotency protection for checkout
9. Rate-limit authentication endpoints
10. Environment variables for all secrets; `.env` files never committed

---

## 8. Development Phases

| Phase | Milestone | Status |
|---|---|---|
| 0 | Planning and documentation | ✅ Complete |
| 1 | Project initialization and configuration | ⬜ Pending |
| 2 | Database architecture and Prisma setup | ⬜ Pending |
| 3 | Authentication and RBAC | ⬜ Pending |
| 4 | Luxury storefront UI/UX | ⬜ Pending |
| 5 | Product management and Cloudinary | ⬜ Pending |
| 6 | Cart, checkout, and inventory | ⬜ Pending |
| 7 | Admin dashboard and order operations | ⬜ Pending |
| 8 | QA, security audit, and deployment | ⬜ Pending |

---

## 9. External Services Required

| Service | Required Credentials | Status |
|---|---|---|
| Hostinger | hPanel login, Node.js app setup | ⬜ Needed |
| Hostinger MariaDB | Host, port, database name, user, password | ⬜ Needed |
| Cloudinary | Cloud name, API key, API secret | ⬜ Needed |
| Domain | DNS configuration | ⬜ Needed |
| SSL | Hostinger-managed or Let's Encrypt | ⬜ Needed |
| SMTP (optional) | For email verification and password reset | ⬜ Needed |

---

## 10. File Inventory

### Pre-existing Files

| File | Status | Action |
|---|---|---|
| `index.php` | XAMPP default redirect | Will be removed when Next.js project is initialized |

### Project Documents

| File | Purpose |
|---|---|
| `PROJECT_BLUEPRINT.md` | This document — system architecture and design |
| `AGENTS.md` | Permanent development instructions for AI agents |
| `DEVELOPMENT_ROADMAP.md` | Detailed phase-by-phase development plan |
| `DECISIONS.md` | Architectural decisions log |
