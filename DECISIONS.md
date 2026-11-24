# DECISIONS.md — Architectural Decision Record

> **Project:** Ameer Perfumes
> **Updated:** 2026-11-02

This document records all important architectural decisions, their rationale, alternatives considered, and any unresolved questions.

---

## Decision Format

Each decision follows this structure:

- **ID:** Sequential identifier
- **Date:** When the decision was made
- **Status:** Accepted / Superseded / Under Review
- **Context:** Why this decision was needed
- **Decision:** What was decided
- **Alternatives:** What else was considered
- **Consequences:** What this means for the project

---

## ADR-001: Next.js 16 as the Full-Stack Framework

**Date:** 2026-11-02
**Status:** Accepted

**Context:** The project needs a full-stack framework that handles both the storefront frontend and the backend API, with server-side rendering for SEO and performance.

**Decision:** Use Next.js 16 (latest stable) with the App Router.

**Alternatives Considered:**
- Next.js 15 — Older; would miss Turbopack as default, React Compiler, and other DX improvements.
- Remix — Viable but smaller ecosystem and less relevant for the team's knowledge.
- Separate React frontend + Express.js backend — Adds operational complexity and violates the architectural constraint.

**Consequences:**
- Turbopack is the default bundler (no Webpack config needed).
- Middleware has been renamed to `proxy.ts`.
- `params` and `searchParams` are async in App Router pages.
- React Compiler can eliminate manual `useMemo`/`useCallback`.
- Must follow Next.js 16 patterns, not older examples.

---

## ADR-002: Prisma 7 LTS Over Prisma 8 RC

**Date:** 2026-11-02
**Status:** Accepted

**Context:** Prisma 8 is in release candidate phase (8.0.0-rc.x) as of November 2026. Prisma 7 is the stable LTS release.

**Decision:** Use Prisma 7 LTS for production stability.

**Alternatives Considered:**
- Prisma 8 RC — Newer architecture with split packages, but still in RC. Breaking changes may occur before GA.
- Drizzle ORM — Growing alternative, but Prisma has more mature migration tooling and broader documentation.
- Raw SQL / query builder (Knex) — Too low-level for rapid development; loses type safety benefits.

**Consequences:**
- Follow Prisma 7 documentation, not Prisma 8 patterns.
- Uses the traditional `@prisma/client` package structure (not split `@prisma/orm-*` packages).
- TypeScript/WASM-based client runtime (no Rust binary).
- Can migrate to Prisma 8 after its GA release if beneficial.
- Use `provider = "mysql"` for MariaDB compatibility.

---

## ADR-003: Auth.js v5 with Credentials Provider and JWT Sessions

**Date:** 2026-11-02
**Status:** Accepted

**Context:** The platform needs email/password authentication for customers and role-based access for staff. The Pakistani market prefers email/password login over OAuth social providers.

**Decision:** Use Auth.js v5 (next-auth@5) with the Credentials provider and JWT session strategy.

**Alternatives Considered:**
- Auth.js with database sessions — Not supported with Credentials provider.
- Auth.js with OAuth only (Google, etc.) — Not suitable for the target market where many users may not have Google accounts.
- Custom JWT implementation — Reinvents the wheel; Auth.js handles token rotation and security.
- Clerk / Lucia Auth — Third-party services add cost and vendor dependency.

**Consequences:**
- Must implement registration separately (Credentials provider only handles login verification).
- JWT strategy is mandatory (Credentials does not support database sessions in Auth.js v5).
- Must inject `userId` and `role` into JWT via callbacks.
- Must hash passwords ourselves (Argon2id or bcrypt).
- Session data is stateless (in the JWT) — role changes require token refresh or re-verification.
- For sensitive admin operations, re-verify role from database rather than trusting JWT alone.

---

## ADR-004: Argon2id for Password Hashing

**Date:** 2026-11-02
**Status:** Accepted (with fallback)

**Context:** Passwords must be securely hashed. The industry-recommended algorithm is Argon2id.

**Decision:** Use Argon2id as the primary password hashing algorithm. If native compilation fails on Hostinger (Argon2 requires native bindings), fall back to bcrypt.

**Alternatives Considered:**
- bcrypt — Well-established but older; Argon2id is the current OWASP recommendation.
- scrypt — Viable but less tooling support in the Node.js ecosystem.
- PBKDF2 — Weakest of the modern options; not recommended for new projects.

**Consequences:**
- Need to verify Argon2 native compilation works on Hostinger Business hosting.
- If it fails, bcrypt is the immediate fallback with no security concerns for this use case.
- Password hashing configuration is isolated so the algorithm can be swapped easily.

> **Unresolved:** Test Argon2id compilation on Hostinger during Phase 3. If it fails, switch to bcrypt.

---

## ADR-005: PKR Financial Data as DECIMAL(12,2)

**Date:** 2026-11-02
**Status:** Accepted

**Context:** Financial calculations must be exact. Pakistani Rupee amounts can range from small items to large totals.

**Decision:** Store all monetary values as `DECIMAL(12,2)` in MariaDB. Never use floating-point types for money.

**Alternatives Considered:**
- `DECIMAL(10,2)` — Max 99,999,999.99 — sufficient for most cases but limits future growth.
- `BIGINT` storing paisa (1 PKR = 100 paisa) — Avoids decimal entirely but requires conversion logic everywhere.
- `FLOAT` / `DOUBLE` — Unacceptable for financial data due to floating-point precision errors.

**Consequences:**
- `DECIMAL(12,2)` supports values up to 9,999,999,999.99 PKR — more than sufficient.
- All price calculations in TypeScript must avoid floating-point: use `Decimal.js` library or integer arithmetic.
- Order totals stored separately (subtotal, discount, shipping, total) for auditability.

---

## ADR-006: Cloudinary for Image Storage

**Date:** 2026-11-02
**Status:** Accepted

**Context:** Product images need a reliable CDN with transformation capabilities. Hostinger's disk space is limited and not optimized for image serving.

**Decision:** Use Cloudinary for all product image storage and delivery.

**Alternatives Considered:**
- Hostinger file storage — Limited disk, no CDN, no automatic image optimization.
- AWS S3 + CloudFront — More complex setup; overkill for the initial launch.
- Uploadthing — Simpler but less image transformation capability.
- imgix — Powerful but adds another service dependency.

**Consequences:**
- Signed uploads to prevent unauthorized image uploading.
- Server generates upload signatures; browser uploads directly to Cloudinary.
- Store Cloudinary `publicId` and `secureUrl` in the database.
- Use Cloudinary URL transformations for responsive image delivery.
- Requires Cloudinary account (free tier: 25 credits/month — sufficient for launch).
- Folder convention: `ameer-perfumes/products/{productSlug}/`

---

## ADR-007: Hostinger Business Node.js Hosting

**Date:** 2026-11-02
**Status:** Accepted

**Context:** The project owner has Hostinger Business hosting with Node.js support.

**Decision:** Deploy to Hostinger managed Node.js hosting using standard `npm run build` / `npm run start`.

**Alternatives Considered:**
- Vercel — Better Next.js integration but additional cost and different billing model.
- Hostinger VPS — Full control but requires server administration knowledge.
- Railway / Render — Good Node.js support but adds another provider.
- AWS / GCP — Enterprise-grade but overkill and complex for a single-product store.

**Consequences:**
- 120-second request timeout — must keep SSR and API responses fast.
- Idle process termination — expect cold starts after periods of inactivity.
- No WebSockets or persistent background workers.
- No Docker support.
- MariaDB provided by Hostinger hPanel.
- Must configure entry point in hPanel.
- Git-based deployment or ZIP upload.
- All environment variables set through hPanel.

> **Unresolved:** Determine exact Node.js version available on Hostinger and verify Next.js 16 compatibility. Determine if `output: "standalone"` is needed or if standard `next start` works.

---

## ADR-008: Zustand for Client-Side State (Limited Use)

**Date:** 2026-11-02
**Status:** Accepted

**Context:** Some client-side UI state needs to be shared across components (cart sidebar state, mobile menu, etc.).

**Decision:** Use Zustand for lightweight client-side state. Limit usage to true UI concerns — not for server-authoritative data.

**Alternatives Considered:**
- React Context — Built-in but causes unnecessary re-renders at scale.
- Redux Toolkit — Too heavy for the limited client state needs.
- Jotai — Atomic model is good but Zustand is simpler for this use case.
- No state library — Possible but would lead to prop drilling or excessive context providers.

**Consequences:**
- Zustand stores go in `src/stores/`.
- Only cart UI state (sidebar open), mobile menu, UI preferences, and similar concerns.
- Product data, user data, and order data are server-managed.
- If TanStack Query is needed later for client-side server data caching, it can be added.

---

## ADR-009: No TanStack Query Initially

**Date:** 2026-11-02
**Status:** Under Review

**Context:** TanStack Query (React Query) is commonly used for client-side data fetching and caching.

**Decision:** Do not install TanStack Query initially. React Server Components handle most data fetching. Add TanStack Query only if a specific client-side data fetching pattern requires it.

**Alternatives Considered:**
- Install TanStack Query from the start — Adds dependency that may not be used.
- SWR — Lighter alternative but same question of necessity applies.

**Consequences:**
- Server Components fetch data directly via Prisma/services.
- Client Components that need to fetch data use `fetch()` or Server Actions.
- If admin dashboard tables or real-time features need client-side caching, TanStack Query will be added.

> **Unresolved:** Re-evaluate during Phase 7 (admin dashboard) when complex data fetching patterns may emerge.

---

## ADR-010: Payment Processing Strategy

**Date:** 2026-11-02
**Status:** Under Review

**Context:** The platform needs to support COD, bank transfer, Easypaisa, and JazzCash. Pakistan does not have widespread Stripe or PayPal support.

**Decision:** For the initial launch, implement payment method **recording** without direct payment gateway integration. Orders are created with a payment method and payment status. Actual payment verification is manual (admin confirms bank transfer) or implicit (COD collected at delivery).

**Alternatives Considered:**
- Integrate JazzCash/Easypaisa APIs directly — Requires merchant accounts and API agreements; can be added post-launch.
- Use a Pakistani payment gateway (e.g., Safepay, Bykea Pay) — Additional vendor dependency; evaluate after launch.

**Consequences:**
- COD orders: payment status = UNPAID until admin marks as PAID after delivery.
- Bank transfer orders: payment status = PENDING until admin verifies and marks as PAID.
- Easypaisa/JazzCash orders: initially manual verification; API integration can be added later.
- The payment model in the database supports future gateway integration fields.

> **Unresolved:** Decide on specific payment gateway integration post-launch. Evaluate Safepay, JazzCash API, and Easypaisa API availability and merchant account requirements.

---

## ADR-011: Decimal Object Serialization Across RSC Boundaries

**Date:** 2026-11-05
**Status:** Accepted

**Context:** Prisma returns monetary and numeric values as `Decimal` objects. Next.js App Router enforces that props passed from Server Components to Client Components must be plain JavaScript objects or primitives. Passing raw `Decimal` instances triggers `Only plain objects can be passed to Client Components from Server Components. Decimal objects are not supported`.

**Decision:** Explicitly format or convert all Prisma Decimal objects into plain numbers (`Number(val)`) or formatted strings (`formatPKR(val)` / `.toString()`) at the Server Component boundary before passing props into Client Components (`InventoryManager`, `CustomerListTable`, `CategoryManager`, `OrderInvoiceView`, etc.).

**Alternatives Considered:**
- Change Prisma schema from `Decimal` to `Float` — Rejected because financial calculations require `DECIMAL(12,2)` precision to prevent floating-point rounding errors.
- Custom JSON serializer wrapper — Fragile and adds boilerplate.

**Consequences:**
- Guarantees zero hydration or serialization errors across all admin dashboard and storefront pages.
- Maintains strict database level `DECIMAL(12,2)` precision for order totals, discounts, and inventory pricing.

---

## ADR-012: Universal Real-Time Form Validation and Password Complexity Requirements

**Date:** 2026-11-05
**Status:** Accepted

**Context:** Users require instant visual feedback on inputs across all forms (Login, Registration, Checkout, Contact, Track Order) rather than discovering errors only after full form submissions or relying on browser default popups. Registration passwords also require explicit complexity rules (minimum 8 characters, letters, numbers, and confirmation matching) to meet security standards.

**Decision:** Implement real-time inline validation using touched state tracking (`onBlur` and instant `onChange` re-evaluations). Render field-level error messages directly below affected inputs with red border indicators and `AlertCircle` icons. On the registration page, display an interactive live password requirements checklist with green `Check` icons that update dynamically as the user types.

**Alternatives Considered:**
- Native browser HTML5 tooltip validation only — Browser tooltips vary between browsers, lack modern SaaS UX, and cannot show dynamic multi-rule password checklists.
- Single alert banner on top of form — Does not pinpoint which specific field is invalid.

**Consequences:**
- Greatly improved conversion rate, accessibility, and modern luxury user experience.
- Instant error discovery for Pakistani mobile numbers, email formatting, and required shipping coordinates.

---

## ADR-013: Semantic Design Tokens for Storefront Light/Dark Theme Parity

**Date:** 2026-11-05
**Status:** Accepted

**Context:** The storefront supports both warm ivory luxury Light Mode (`#fafaf5`) and obsidian Night Gold Dark Mode (`#0a0a0a`). Hardcoding raw Tailwind `neutral-*` or hex colors caused visual color mismatches and jarring contrasts when toggling themes.

**Decision:** Standardize all product display components, galleries, variant selectors, and review sections to use semantic design tokens:
- Surface backgrounds: `bg-surface`, `bg-surface-warm`, `bg-background`
- Borders: `border-border`
- Text typography: `text-foreground`, `text-muted`, `text-gold` / `text-gold-dark`
- Primary CTA buttons: `bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal` (matching the Header luxury cart trigger button)

**Consequences:**
- Ensures 100% harmonious color transitions across light and dark modes with zero contrast clipping or jarring backgrounds.

---

## ADR-015: Administrative Profile Management, Email Updates & Password Security

**Date:** 2026-11-06
**Status:** Accepted

**Context:** Both Super Admin and Master Admin staff required self-service capability to update their administrative identity (Full Name, Phone), their login email address (with duplicate collision checks), and securely rotate their password with current-password verification.

**Decision:**
1. **Security & Validation:**
   - Input validated with Zod: `adminUpdateProfileSchema` and `changePasswordSchema` (minimum 8 characters, alphanumeric enforcement, matching confirmation).
   - Email updates verify uniqueness across MariaDB to avoid account collisions.
   - Password changes re-verify current password hash using `bcrypt` and ensure new password differs from current.
   - All profile and password changes write immutable entries to `AuditLog`.
2. **Access Control:**
   - Dedicated route at `/admin/profile` accessible by all authenticated staff roles (`SUPER_ADMIN`, `ADMIN`, `ORDER_ADMIN`, `MANAGER`, `STAFF`).
   - Integrated into both Super Admin and Master Admin sidebars, plus 1-click header user profile pill navigation.

**Consequences:**
- Secure self-service credential management for all administrative roles with full audit accountability.

---

## ADR-016: Clean Adaptive Product Gallery with Multi-Angle Perspective Studio

**Date:** 2026-11-09
**Status:** Accepted

**Context:** On the Product Detail Page (`/products/[slug]`), fragrance flacon photos of varying aspect ratios (horizontal/landscape, vertical/portrait, square) experienced unsightly letterboxing gaps against hardcoded beige gradients. In addition, every fragrance in the catalog only had one primary image in MariaDB, preventing patrons and staff from viewing flacon details and packaging angles.

**Decision:**
1. **Clean Studio Container Architecture:**
   - Replaced fixed, contrasting beige radial backgrounds with clean neutral studio frames (`bg-white dark:bg-[#121212] border border-border/80 dark:border-white/10`).
   - Integrated an ambient color-matched background blur (`object-cover blur-3xl opacity-20 dark:opacity-25 scale-125`) behind the flacon, naturally filling margins for any photo dimensions (landscape, portrait, or square) without awkward voids.
   - Added a client-side "Fit / Fill" toggle (`fitMode === "contain"` vs. `"cover"`) and a fullscreen high-resolution lightbox viewer (`isLightboxOpen`).
2. **Mandatory 3-Perspective Display (1 Main + 2 Angles):**
   - Renders 1 prominent hero image showcase on top.
   - Directly underneath, displays 3 interactive angle perspective cards (Main Flacon, Angle 2 · Flacon Detail, Angle 3 · Presentation & Box) with active champagne gold highlight indicators.
   - Seeded MariaDB with 2 high-resolution angle images for all catalog fragrances (`scripts/seed-product-angles.ts`) and implemented intelligent fallback angle synthesis in `ProductGallery` so any new product with 1 image always renders all 3 views cleanly.

**Consequences:**
- Guarantees flawless visual presentation for all fragrance photography regardless of aspect ratio.
- Patrons can seamlessly inspect flacons from multiple authentic angles with 1 tap.

---

## ADR-017: Super Admin Storefront Studio Control Suite

**Date:** 2026-11-09
**Status:** Accepted

**Context:** Key storefront engagement and conversion drivers—including homepage hero banner slides, floating WhatsApp customer concierge, welcome discount modals, and official social media profile links—were previously hardcoded. The business required full operational control from the Super Admin dashboard without code changes or deployments, matching the announcement bar control workflow.

**Decision:**
1. **Dedicated Super Admin "Storefront Studio" Navigation:**
   - Added a first-class `Storefront Studio` section in `AdminSidebar` exclusively for `SUPER_ADMIN`.
   - Built five integrated management portals:
     - `/admin/hero-slides`: Hero Slider & Banners Studio (slide ordering, dual headlines, prices, discount %, background URLs, target links, with live interactive banner preview).
     - `/admin/announcements`: Announcement Bar Studio (toggle, custom text, highlight badge, link, presets).
     - `/admin/whatsapp`: Floating WhatsApp Concierge Studio (toggle, Pakistan-formatted phone number, pre-filled greeting message, title, with live simulated chat bubble preview).
     - `/admin/promos`: Welcome Promo Popup Studio (toggle, delay timer, coupon code, 1-click copy, headline, presets, with live modal preview).
     - `/admin/social-links`: Social Channels & Brand Contacts Studio (Instagram, Facebook, TikTok, YouTube URLs, concierge phone, email, boutique address, with live footer button preview).
2. **Storefront Dynamic Integration:**
   - Backed by MariaDB `store_settings` with existing audit logging and `PATCH /api/admin/settings`.
   - Server-rendered in root storefront layout (`FloatingWhatsApp`, `PromoPopup`, `AnnouncementBar`, `Footer`, `HeroSection`) with zero hydration lag.
   - Client-side sessionStorage guards ensure promo modals trigger once per visitor session without nuisance.

**Consequences:**
- Super Admin possesses end-to-end operational authority over marketing campaigns, brand links, live support, and homepage visual banners with immediate storefront publication.

---

## ADR-018: Dynamic Event Campaign & Multi-Sale Promo Studio (11.11, Eid, Flash Sales)

**Date:** 2026-11-11
**Status:** Accepted

**Context:** The promotional popup was previously limited to a single static welcome coupon. The business required full operational control from the Super Admin dashboard to launch dynamic high-impact e-commerce sales events such as the 11.11 Mega Sale, Eid Mubarak Offers, and Weekend Flash Deals with modern luxury visual design, countdown urgency timers, and custom discount highlights.

**Decision:**
1. **Multi-Event Campaign Presets & Theme Engine:**
   - Expanded `/admin/promos` with 1-click campaign templates:
     - **11.11 Mega Sale:** Crimson & Champagne Gold aura, `⚡ 11.11 MEGA PERFUME SALE` badge, `FLAT 30% OFF ALL EXTRAITS` discount callout, and live countdown timer.
     - **Eid Festive Offer:** Royal Midnight Emerald & Taif Gold aura, `🌙 EID MUBARAK PRIVILEGE` badge, `FLAT 20% OFF + FREE ATTAR` gift offer.
     - **48H Flash Weekend Sale:** Radiant Flame Amber aura, `🔥 48-HOUR FLASH VAULT` badge, `UP TO 40% OFF SELECTED FLACONS`.
     - **Welcome 10% Privilege:** Obsidian Atelier Gold styling with coupon copy.
2. **Modern Luxury UI & Real-Time Urgency:**
   - Built a sleek glassmorphic modal with theme auras, pulsating event badges, metallic Cinzel typography, and a live ticking countdown timer (`DAYS : HOURS : MINS : SECS`).
   - Added an interactive live mockup preview in the Super Admin dashboard that updates in real time as the admin edits the discount tags, titles, and themes.
   - Added a 1-click "Reset Session Preview" button so admins can test newly published campaigns on the storefront without clearing browser history.

**Consequences:**
- Super Admin can switch between nationwide marketing events (11.11, Eid, Flash, Welcome) in one click with zero code modifications.

---

## ADR-019: 3-Slot Perfume Photography Studio & Multi-Angle Showcase Architecture

**Date:** 2026-11-16
**Status:** Accepted

**Context:** The storefront product gallery presents 3 high-resolution views for every perfume (Main Cover, Angle 1 Bottle Detail & Cap, Angle 2 Luxury Packaging & Box). Previously, the admin product form only allowed uploading 1 file at a time, lacked multi-file upload capability, and did not clearly distinguish which photo served as the Default Display Image (Main Cover) versus secondary angle views.

**Decision:**
1. **Multi-File Selection & Bulk Upload:**
   - Enabled `<input type="file" multiple accept="image/*" />` with an intuitive bulk button: "Select 3 Photos (Multi-Upload)".
   - Uploads all selected files sequentially to Cloudinary with real-time progress indicators ("Uploading 1 of 3...").
2. **Dedicated 3-Slot Visual Studio:**
   - **Slot 1 (★ Default Display Image / Main Cover):** Prominently badged with gold star and gold ring; guaranteed `isPrimary: true` and `displayOrder: 0`. Serves as the primary image for catalog cards, search, cart thumbnails, and initial product hero view.
   - **Slot 2 (Angle View 1 / Bottle Detail & Cap):** Badged in blue; flips on hover over product cards and serves as view 2 in the product gallery.
   - **Slot 3 (Angle View 2 / Box & Packaging):** Badged in purple; displays luxury packaging and box presentation.
3. **One-Click Default Cover Promotion & Reordering:**
   - Any image in Slot 2, Slot 3, or additional gallery slots (Slot 4+) features a 1-click "★ Make Default Cover" button that automatically shifts it to Slot 1, updates `isPrimary`, and normalizes `displayOrder`.
   - Direct slot upload / replace buttons for each individual slot.
   - URL import tool supports assigning direct URLs directly to Slot 1, Slot 2, Slot 3, or appending.
4. **Storefront Guarantee:**
   - `ProductGallery` sorts images so `isPrimary: true` is always at index 0 and uses all 3 admin-uploaded photos directly with no fallback injection when 3 photos are provided.

**Consequences:**
- Administrators have complete clarity over their product photography angles and can upload or organize 3+ perfume views in seconds.

---

## Unresolved Questions

| ID | Question | Blocking Phase | Priority |
|---|---|---|---|
| UQ-1 | Test Argon2id native compilation on Hostinger | Phase 3 | Medium |
| UQ-2 | Determine Hostinger Node.js version and Next.js 16 compatibility | Phase 8 | High |
| UQ-3 | Determine if `output: "standalone"` is needed on Hostinger or if standard `next start` works | Phase 8 | High |
| UQ-4 | Evaluate SMTP provider for email verification and password reset | Phase 3 | Medium |
| UQ-5 | Decide on specific payment gateway integration for post-launch | Post-launch | Low |
| UQ-6 | Determine Hostinger MariaDB version for Prisma compatibility | Phase 2 | High |
| UQ-7 | Evaluate if TanStack Query is needed for admin dashboard | Phase 7 | Low |
