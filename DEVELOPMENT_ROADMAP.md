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

## Phase 3 — Authentication & RBAC ⬜

**Status:** Pending
**Depends on:** Phase 2

### Objective

Implement secure user authentication and role-based access control.

### Tasks

- [ ] Configure Auth.js v5 with Credentials provider and JWT sessions
- [ ] Implement customer registration API with Zod validation
- [ ] Implement password hashing (Argon2id or bcrypt)
- [ ] Implement login flow
- [ ] Implement logout
- [ ] Create JWT callbacks for role injection
- [ ] Create authorization utilities (`requireAuth`, `requireRole`, `requireAdmin`)
- [ ] Implement password reset flow
- [ ] Implement first-admin setup procedure
- [ ] Create login and registration UI pages
- [ ] Implement rate limiting for auth endpoints
- [ ] Protect all admin API routes
- [ ] Implement session expiration handling
- [ ] Test all auth flows

### Acceptance Criteria

- Customer can register, login, and logout
- Invalid credentials are rejected with safe error messages
- Duplicate registration is prevented
- Admin routes return 403 for customers
- Admin routes return 401 for unauthenticated users
- Password hashes never appear in API responses

---

## Phase 4 — Luxury Storefront UI/UX ⬜

**Status:** Pending
**Depends on:** Phase 3

### Objective

Design and implement the customer-facing storefront with luxury aesthetics.

### Tasks

- [ ] Implement premium layout (header, footer, mobile navigation)
- [ ] Build homepage: announcement bar, hero, featured collections, bestsellers, new arrivals, brand story, testimonials, newsletter, footer
- [ ] Build shop page: product grid, filters (category, price, size, availability), sorting, pagination, search
- [ ] Build product detail page: gallery, variants, pricing, stock, add-to-cart, wishlist, reviews, related products
- [ ] Build about, contact, and policy pages
- [ ] Build cart page
- [ ] Build customer account pages (profile, addresses, order history, order tracking)
- [ ] Implement responsive design for all pages
- [ ] Implement loading, empty, and error states
- [ ] Add subtle animations and transitions
- [ ] Use development sample content with clear placeholders

### Acceptance Criteria

- All pages render correctly on mobile, tablet, and desktop
- Design feels premium and editorial, not like a generic template
- Gold accent is used sparingly
- Typography is elegant and readable
- All interactive elements are keyboard accessible
- No layout overflow or broken images

---

## Phase 5 — Product Management & Cloudinary ⬜

**Status:** Pending
**Depends on:** Phase 4

### Objective

Implement the admin product catalog management and Cloudinary image integration.

### Tasks

- [ ] Build admin product CRUD (create, edit, archive, restore)
- [ ] Implement category management
- [ ] Implement product variant management (size, price, SKU, stock)
- [ ] Configure Cloudinary SDK with server-side signed uploads
- [ ] Implement browser-to-Cloudinary direct uploads with authorization
- [ ] Support multiple images per product with ordering
- [ ] Support image deletion and replacement
- [ ] Implement product listing with search, filters, sorting, pagination
- [ ] Implement slug-based product detail pages
- [ ] Support product states: ACTIVE, DRAFT, ARCHIVED
- [ ] Support fragrance metadata (notes, family, gender)
- [ ] Implement SEO fields (title, description)

### Acceptance Criteria

- Admin can create a product with variants and images
- Admin can edit and archive products
- Unauthorized users cannot access admin product APIs
- Cloudinary API secret is never exposed to the browser
- Product images display correctly on the storefront
- Product search and filters work with database queries

---

## Phase 6 — Cart, Checkout & Inventory ⬜

**Status:** Pending
**Depends on:** Phase 5

### Objective

Implement the complete shopping and order creation workflow.

### Tasks

- [ ] Implement server-persisted shopping cart
- [ ] Cart operations: add, remove, update quantity, variant selection
- [ ] Server-side price recalculation (never trust browser prices)
- [ ] Build checkout flow: customer info, shipping address, delivery, order summary, coupon, payment method, confirmation
- [ ] Support Pakistani addresses (provinces, cities)
- [ ] Support payment methods: COD, bank transfer, Easypaisa, JazzCash
- [ ] Implement order creation with database transaction
- [ ] Atomic inventory deduction on order creation
- [ ] Idempotency protection for duplicate checkout submissions
- [ ] Order item price snapshots (historical)
- [ ] Coupon validation (percentage, fixed, expiry, limits, per-customer)
- [ ] Shipping calculation
- [ ] Low-stock indicators
- [ ] Prevent negative stock

### Acceptance Criteria

- Normal checkout creates order, deducts stock, records payment
- Insufficient stock prevents checkout with clear message
- Invalid/expired coupons are rejected
- Duplicate submissions don't create duplicate orders
- Concurrent purchases don't oversell inventory
- Failed transactions roll back completely
- COD orders show payment as UNPAID

---

## Phase 7 — Admin Dashboard & Order Operations ⬜

**Status:** Pending
**Depends on:** Phase 6

### Objective

Implement the administrative control center for managing the business.

### Tasks

- [ ] Build dashboard: sales, orders, customers, revenue, low-stock, recent orders
- [ ] All dashboard stats from real database queries
- [ ] Distinguish gross sales, paid revenue, unpaid COD
- [ ] Order management: view, search, filter, detail, status updates, tracking, notes, invoices
- [ ] Process cancellations, returns, refunds
- [ ] Customer management: search, profiles, order history, spending
- [ ] Inventory management: stock by variant, adjustments with reasons, movement history
- [ ] Coupon management: CRUD, activation, limits, redemption history
- [ ] Settings: banners, shipping charges, contact info, policies, staff accounts
- [ ] Audit logging for sensitive actions
- [ ] Responsive admin layout with sidebar, tables, pagination, toasts

### Acceptance Criteria

- Dashboard displays accurate real-time data
- All order status transitions work correctly
- Inventory adjustments create audit records
- Staff with restricted roles cannot access admin-only features
- Sensitive data (passwords, payment details) not exposed

---

## Phase 8 — QA, Security & Deployment ⬜

**Status:** Pending
**Depends on:** Phase 7

### Objective

Final quality assurance, security audit, and Hostinger deployment preparation.

### Tasks

- [ ] Run and fix: TypeScript checks, ESLint, production build
- [ ] Security audit: auth, passwords, sessions, RBAC, APIs, validation, uploads, checkout
- [ ] End-to-end scenario testing (16 scenarios)
- [ ] Prepare Hostinger deployment configuration
- [ ] Configure production environment variables
- [ ] Production migration strategy
- [ ] Domain and SSL configuration guide
- [ ] Create documentation: DEPLOYMENT.md, SECURITY.md, DATABASE_GUIDE.md, ENVIRONMENT_VARIABLES.md, BACKUP_AND_RECOVERY.md, FINAL_TEST_REPORT.md
- [ ] Production readiness assessment

### Acceptance Criteria

- All tests pass
- No critical security vulnerabilities
- Production build succeeds
- Deployment documentation is complete and accurate
- All required external credentials are documented
- Clear deployment commands provided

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
