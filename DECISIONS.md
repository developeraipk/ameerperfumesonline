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
