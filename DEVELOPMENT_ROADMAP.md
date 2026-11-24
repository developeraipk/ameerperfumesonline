# DEVELOPMENT ROADMAP — Ameer Perfumes

> **Updated:** 2026-11-02
> **Current Phase:** Phase 0 ✅

---

## Phase 0 — Planning & Documentation ✅

**Status:** Complete
**Date:** 2026-11-02

### Deliverables

- [x] Inspect project folder and development environment
- [x] Document Node.js (v24.21.0), npm (v11.19.0), Git (v2.55.0) versions
- [x] Identify pre-existing files (`index.php` — XAMPP default, safe to replace)
- [x] Research current stable versions of all framework dependencies
- [x] Create `PROJECT_BLUEPRINT.md`
- [x] Create `AGENTS.md`
- [x] Create `DEVELOPMENT_ROADMAP.md` (this file)
- [x] Create `DECISIONS.md`

---

## Phase 1 — Project Initialization ✅

**Status:** Complete
**Date:** 2026-11-02
**Depends on:** Phase 0

### Objective

Create the technical foundation: Next.js 16 application with all core dependencies installed and configured.

### Tasks

- [x] Initialize Next.js 16 with App Router, TypeScript, Tailwind CSS, ESLint, `src/` directory
- [x] Install production dependencies: Prisma 7 LTS, Auth.js v5 (next-auth@5 beta), Zod, React Hook Form, Zustand, Lucide React, Sonner, Cloudinary SDK
- [x] Install and configure shadcn/ui primitives (`clsx`, `tailwind-merge`, `class-variance-authority`)
- [x] Create the scalable directory structure (`app/`, `components/`, `lib/`, `services/`, etc.)
- [x] Configure path aliases (`@/` → `src/`)
- [x] Configure `next.config.ts` (Cloudinary remotePatterns, Turbopack)
- [x] Configure TypeScript strict mode
- [x] Create `.env.example` with all required variable placeholders
- [x] Create `.gitignore` (safeguarding environment credentials)
- [x] Create `README.md`
- [x] Create reusable utility functions (`cn()`, API response helpers, error handling, PKR formatters)
- [x] Configure environment variable validation (`src/lib/env.ts` with Zod)
- [x] Set up luxury design foundation (Ivory `#FAFAF5`, Deep Charcoal `#141414`, Champagne Gold `#C9A96E`)
- [x] Add npm scripts: `dev`, `build`, `start`, `lint`, `typecheck`
- [x] Verify: `npm run lint` passes (0 errors)
- [x] Verify: `npm run typecheck` passes (0 errors)
- [x] Verify: `npm run build` succeeds (100% clean build)

### Acceptance Criteria

- [x] Application compiles cleanly
- [x] All verification commands pass without errors
- [x] Directory structure matches the planned architecture
- [x] Clean dependencies aligned with approved stack

---

## Phase 2 — Database Architecture ✅

**Status:** Complete
**Date:** 2026-11-02
**Depends on:** Phase 1

### Objective

Design and implement the complete database schema with Prisma 7 and MariaDB.

### Tasks

- [x] Configure Prisma 7 with MySQL provider & `@prisma/adapter-mariadb` driver adapter
- [x] Design all 23 database models (User, Account, Session, Address, Category, ProductCategory, Product, ProductVariant, ProductImage, Cart, CartItem, Wishlist, WishlistItem, Order, OrderItem, Payment, Coupon, CouponUsage, InventoryMovement, Review, Banner, ShippingZone, StoreSetting, AuditLog)
- [x] Define relationships, foreign keys, indexes, and unique constraints
- [x] Use `DECIMAL(12,2)` for all PKR monetary fields (subtotal, discount, shipping, total, price, compareAtPrice)
- [x] Create `prisma/schema.prisma` and `prisma.config.ts` conforming to Prisma 7 standards
- [x] Create singleton Prisma client in `src/lib/prisma.ts` with connection pooling
- [x] Create `prisma/seed.ts` with safe Pakistani fragrance development data & settings
- [x] Configure local MariaDB connection on XAMPP (127.0.0.1:3306)
- [x] Run initial migration: `20261102091952_init_schema`
- [x] Validate Prisma schema (`npx prisma validate` passes)
- [x] Generate Prisma Client types (`npx prisma generate` passes)
- [x] Execute database seed (`npx prisma db seed` succeeded)
- [x] Create database guide and relationship documentation (`DATABASE_GUIDE.md`)

### Acceptance Criteria

- [x] `prisma validate` passes
- [x] `prisma generate` produces typed client
- [x] Migrations applied cleanly to local MariaDB instance
- [x] Seed data loaded successfully
- [x] All relationships, constraints, and DECIMAL fields verified

---

## Phase 3 — Authentication & RBAC ✅

**Status:** Complete
**Date:** 2026-11-02
**Depends on:** Phase 2

### Objective

Implement secure user authentication and role-based access control.

### Tasks

- [x] Configure Auth.js v5 with Credentials provider and JWT sessions (`src/auth.ts`)
- [x] Implement customer registration API with Zod validation (`POST /api/auth/register`)
- [x] Implement password hashing with bcrypt (12 salt rounds in `src/lib/password.ts`)
- [x] Implement login flow with Auth.js credentials authorization
- [x] Create JWT and Session callbacks for role & user ID injection
- [x] Create server-side authorization utilities with live DB role re-verification (`requireAuth`, `requireRole`, `requireAdmin`, `requireStaff`)
- [x] Implement customer profile & address management endpoints (`/api/user/profile`, `/api/user/addresses`)
- [x] Implement CLI-based secure first-admin setup procedure (`scripts/setup-admin.ts`)
- [x] Create luxury login and registration UI pages (`src/app/(auth)/login`, `src/app/(auth)/register`)
- [x] Implement sliding-window rate limiting for auth endpoints (`src/lib/rate-limit.ts`)
- [x] Protect administrative API routes (`/api/admin/*`)
- [x] Comprehensive test suite covering all 8 auth/RBAC scenarios (16 passed tests)

### Acceptance Criteria

- [x] Customer registration with Zod validation and safe response (no password leaks)
- [x] Credentials verification and invalid password rejection
- [x] Duplicate registration returns ConflictError (409)
- [x] Admin routes return 403 Forbidden for customers and staff
- [x] Admin routes return 401 for unauthenticated sessions
- [x] Inactive accounts are immediately rejected
- [x] Automated test suite passed: 16 assertions, 0 failed

---

## Phase 4 — Luxury Storefront UI/UX ✅

**Status:** Complete
**Date:** 2026-11-02
**Depends on:** Phase 3

### Objective

Design and implement the customer-facing storefront with luxury aesthetics.

### Tasks

- [x] Implement premium layout (`AnnouncementBar`, `Header`, `Footer`, `MobileNav`, `CartDrawer`)
- [x] Build editorial homepage: hero section, featured collections, bestsellers, new arrivals, brand story, testimonials, newsletter
- [x] Build shop catalog page (`/shop`): database product grid, category filtering, gender and size filters, search, sorting
- [x] Build product detail page (`/products/[slug]`): image gallery, size variant selector, real-time PKR pricing, stock indicator, notes pyramid, add to cart, wishlist, customer reviews, related fragrances
- [x] Build shopping cart page (`/cart`) & slide-over bag drawer (`CartDrawer`) with Zustand store
- [x] Build customer account pages (`/account`): order history snapshot, saved addresses
- [x] Build supporting pages: About (`/about`), Concierge Contact (`/contact`), Order Tracking (`/track-order`), Shipping & Return Policy (`/shipping-and-returns`), Privacy Policy (`/privacy-policy`), Terms of Service (`/terms`)
- [x] Implement responsive design for mobile, tablet, and desktop
- [x] Implement loading states, empty states, and toast notifications
- [x] Verify: `npm run typecheck`, `npm run lint`, and `npm run build` (all 20 routes generated cleanly)

### Acceptance Criteria

- [x] All 20 storefront pages render correctly across breakpoints
- [x] Design embodies luxury international aesthetic (Ivory white, Deep Charcoal, Champagne gold used with restraint)
- [x] Typography uses high-legibility serif headings and clean sans-serif controls
- [x] Full accessibility and keyboard responsiveness
- [x] Zero build warnings, zero lint issues, zero type errors

---

## Phase 5 — Product Management & Cloudinary ✅

**Status:** Completed
**Depends on:** Phase 4

### Objective

Implement the admin product catalog management and Cloudinary image integration.

### Tasks

- [x] Build admin product CRUD (`createProduct`, `updateProduct`, `archiveProduct`, `restoreProduct`)
- [x] Implement category management (`createCategory`, `getAllAdminCategories`, `/admin/categories`)
- [x] Implement product variant management (size, price, compareAtPrice, SKU, stock quantity, availability)
- [x] Configure Cloudinary SDK with server-side signed uploads (`/api/upload/sign`)
- [x] Implement browser-to-Cloudinary direct uploads with manager/admin authorization
- [x] Support multiple images per product with ordering and primary cover designation
- [x] Support image deletion and replacement (`DELETE /api/upload`)
- [x] Implement admin product listing with search, status filters (ALL, ACTIVE, DRAFT, ARCHIVED), and instant actions
- [x] Implement slug-based product detail pages and auto-slug generation
- [x] Support product states: ACTIVE, DRAFT, ARCHIVED (soft archiving with zero loss of order history)
- [x] Support fragrance metadata (top notes, heart notes, base notes, family, gender)
- [x] Implement SEO fields (seoTitle, seoDescription)
- [x] Automated test suite: `scripts/test-product-management.ts` (all 20 assertions passing)
- [x] Verify: `npm run typecheck`, `npm run lint`, and `npm run build` (35 routes generated cleanly)

### Acceptance Criteria

- [x] Admin can create a product with variants and images
- [x] Admin can edit and archive products
- [x] Unauthorized users cannot access admin product APIs (re-verified against MariaDB)
- [x] Cloudinary API secret is never exposed to the browser
- [x] Product images display correctly on the storefront
- [x] Product search and filters work with database queries

---

## Phase 6 — Cart, Checkout & Inventory ✅

**Status:** Completed
**Depends on:** Phase 5

### Objective

Implement the complete shopping and order creation workflow.

### Tasks

- [x] Implement persistent shopping cart (`useCartStore`) and real-time server quote synchronization
- [x] Cart operations: add, remove, update quantity, variant selection
- [x] Server-side authoritative price recalculation (`calculateOrderQuote`) — browser prices never trusted
- [x] Build luxury checkout flow (`/checkout`): customer details, Pakistani shipping destination, shipping method, coupon redemption, payment selection, and financial breakdown
- [x] Support Pakistani addresses: provinces (Sindh, Punjab, KPK, Balochistan, Islamabad, AJK, GB), major cities, postal codes, and +92 mobile format
- [x] Support payment methods: Cash on Delivery (COD), Direct Bank Transfer (IBFT), JazzCash, and Easypaisa
- [x] Implement order creation within MariaDB atomic transaction (`prisma.$transaction`)
- [x] Atomic inventory deduction on order creation with `SALE` ledger movements
- [x] Idempotency protection (`idempotencyKey`) preventing duplicate submissions or double stock deduction
- [x] Order item historical price snapshots (`productName`, `variantSku`, `variantSize`, `unitPrice`, `quantity`, `subtotal`)
- [x] Coupon validation (`validateCouponCode`): percentage and fixed discounts, minimum bag value, expiry, overall redemptions, and per-user limits
- [x] Shipping fee calculation matching regional shipping zones and free royal delivery on orders over Rs. 10,000
- [x] Stock verification preventing overselling or negative stock
- [x] Luxury order confirmation page (`/checkout/confirmation`) with bank details, till info, and WhatsApp concierge link
- [x] Real-time order tracking integration (`/track-order` & `GET /api/orders/track`)
- [x] Automated test suite: `scripts/test-checkout-inventory.ts` (all 26 assertions passing)
- [x] Verify: `npm run typecheck`, `npm run lint`, and `npm run build` (all 40 routes generated cleanly)

### Acceptance Criteria

- [x] Normal checkout creates order, deducts stock, records payment
- [x] Insufficient stock prevents checkout with clear message
- [x] Invalid/expired coupons are rejected
- [x] Duplicate submissions don't create duplicate orders
- [x] Concurrent purchases don't oversell inventory
- [x] Failed transactions roll back completely
- [x] COD orders show payment as UNPAID

---

## Phase 7 — Admin Dashboard & Order Operations ✅

**Status:** Completed
**Date:** 2026-11-02
**Depends on:** Phase 6

### Objective

Implement the administrative control center for managing the business.

### Tasks

- [x] Build dashboard: sales, orders, customers, revenue, low-stock, recent orders
- [x] All dashboard stats from real database queries
- [x] Distinguish gross sales, paid revenue, unpaid COD
- [x] Order management: view, search, filter, detail, status updates, tracking, notes, invoices
- [x] Process cancellations with atomic stock restoration and cancellation movements
- [x] Customer management: search, profiles, order history, spending
- [x] Inventory management: stock by variant, adjustments with reasons, movement history
- [x] Coupon management: CRUD, activation, limits, redemption history
- [x] Settings: banners, shipping charges, contact info, policies, bank IBFT details
- [x] Audit logging for sensitive inventory and order actions
- [x] Responsive admin layout with sidebar, tables, pagination, toasts
- [x] Automated test suite: `scripts/test-admin-operations.ts` (all 27 assertions passing)
- [x] Verify: `npm run typecheck`, `npm run lint`, and `npm run build` (all 35 routes generated cleanly)

### Acceptance Criteria

- [x] Dashboard displays accurate real-time data
- [x] All order status transitions work correctly
- [x] Inventory adjustments create audit records
- [x] Staff with restricted roles cannot access admin-only features
- [x] Sensitive data (passwords, payment details) not exposed
- [x] Automated test suite passed: 27 assertions, 0 failed

---

## Phase 8 — QA, Security & Deployment ✅

**Status:** Completed
**Date:** 2026-11-02
**Depends on:** Phase 7

### Objective

Final quality assurance, security audit, and Hostinger deployment preparation.

### Tasks

- [x] Run and fix: TypeScript checks, ESLint, production build
- [x] Security audit: auth, passwords, sessions, RBAC, APIs, validation, uploads, checkout
- [x] End-to-end scenario testing (`scripts/test-e2e-suite.ts` — 16 scenarios passed)
- [x] Modern luxury storefront redesign: Left logo, centered nav with sliding underline, right buttons, Dark/Light mode toggle, smooth 4-slide hero
- [x] Storefront Announcement Bar Studio (`/admin/announcements`) with live preview, presets, and direct sidebar access
- [x] Administrative Self-Service Profile & Password Management (`/admin/profile`) for both Super Admin and Master Admin
- [x] Prepare Hostinger deployment configuration (`output: "standalone"`, connection pooling)
- [x] Configure production environment variables reference
- [x] Production migration strategy (`npx prisma migrate deploy`)
- [x] Create complete documentation: DEPLOYMENT.md, SECURITY.md, DATABASE_GUIDE.md, ENVIRONMENT_VARIABLES.md, BACKUP_AND_RECOVERY.md, FINAL_TEST_REPORT.md
- [x] Production readiness assessment (105/105 passed tests, zero errors)

### Acceptance Criteria

- [x] All tests pass (105 total passed assertions across all suites)
- [x] No critical security vulnerabilities
- [x] Production build succeeds (35/35 routes compiled cleanly)
- [x] Deployment documentation is complete and accurate
- [x] All required external credentials are documented
- [x] Clear deployment commands provided

---

## Timeline Estimates

| Phase | Estimated Effort | Cumulative |
|---|---|---|
| Phase 0 | 1 session | ✅ Done |
| Phase 1 | 1 session | 2 sessions |
| Phase 2 | 1 session | 3 sessions |
| Phase 3 | 1-2 sessions | 4-5 sessions |
| Phase 4 | 2-3 sessions | 6-8 sessions |
| Phase 5 | 1-2 sessions | 7-10 sessions |
| Phase 6 | 2-3 sessions | 9-13 sessions |
| Phase 7 | 2-3 sessions | 11-16 sessions |
| Phase 8 | 1-2 sessions | 12-18 sessions |

> **Note:** A "session" represents one focused development interaction. Complex phases may span multiple sessions based on review feedback and iteration.
