# AGENTS.md — Permanent Development Instructions

> **Project:** Ameer Perfumes
> **Updated:** 2026-11-02
> **Status:** Active — Read this before every code change.

---

## 1. Read Before Coding

Before making any change to this project, you MUST:

1. Read this file (`AGENTS.md`) completely.
2. Read `PROJECT_BLUEPRINT.md` to understand the architecture.
3. Read `DEVELOPMENT_ROADMAP.md` to understand the current phase.
4. Read `DECISIONS.md` to understand past architectural choices.
5. Inspect existing code in the affected area before modifying it.

---

## 2. Technology Constraints

### USE ONLY

- **Next.js 16** App Router (no Pages Router)
- **TypeScript** (strict mode)
- **Tailwind CSS** for styling
- **shadcn/ui** for UI component primitives
- **Prisma 7 LTS** with MySQL provider for MariaDB
- **Auth.js v5** (next-auth@5) with Credentials provider and JWT sessions
- **Zod** for all input validation
- **React Hook Form** for form management
- **Zustand** for client-side state (only when appropriate)
- **Cloudinary** for image storage
- **Lucide React** for icons
- **Sonner** for toast notifications

### NEVER INTRODUCE WITHOUT APPROVAL

- Express.js
- Supabase or Firebase
- MongoDB or Redis
- GraphQL
- Docker (for development)
- Microservices architecture
- Any additional backend framework or database

If a requirement seems to need something outside the approved stack, document the need in `DECISIONS.md` and ask for approval.

---

## 3. Code Standards

### TypeScript

- Use `strict: true` in `tsconfig.json`.
- Never use `any` unless absolutely unavoidable and documented.
- Define explicit types for all function parameters, return values, and API responses.
- Use Zod schemas for runtime validation; derive TypeScript types from Zod where possible.

### File Organization

```
src/
  app/              # Next.js App Router pages and layouts
    (store)/         # Public storefront routes
    (auth)/          # Authentication routes
    admin/           # Admin dashboard routes
    api/             # API Route Handlers
  components/        # React components
    ui/              # shadcn/ui components
    layout/          # Layout components (header, footer, sidebar)
    storefront/      # Storefront-specific components
    products/        # Product display components
    admin/           # Admin-specific components
  lib/               # Utility functions, configurations, constants
  services/          # Business logic layer (database operations)
  hooks/             # Custom React hooks
  stores/            # Zustand stores
  types/             # TypeScript type definitions
```

### Naming Conventions

- **Files:** `kebab-case.ts` / `kebab-case.tsx`
- **Components:** `PascalCase`
- **Functions:** `camelCase`
- **Constants:** `UPPER_SNAKE_CASE`
- **Database fields (Prisma):** `camelCase` in schema, maps to `snake_case` columns via `@map`
- **API routes:** `kebab-case` paths
- **Zod schemas:** `camelCaseSchema` (e.g., `createProductSchema`)

### Import Aliases

- `@/` maps to `src/`
- Use path aliases consistently: `@/components/...`, `@/lib/...`, `@/services/...`

---

## 4. Architecture Rules

### Server vs. Client

- Default to **React Server Components** (RSC).
- Use `"use client"` only when the component needs:
  - Browser event handlers (onClick, onChange, etc.)
  - React hooks (useState, useEffect, etc.)
  - Browser APIs (localStorage, window, etc.)
- Never import server-only code (Prisma, env secrets) into client components.

### API Design

- Use Next.js **Route Handlers** for all API endpoints.
- Validate all request bodies with Zod.
- Return consistent JSON response shapes:
  ```typescript
  // Success
  { success: true, data: { ... } }
  
  // Error
  { success: false, error: { message: "...", code: "..." } }
  ```
- Use appropriate HTTP status codes.
- Never return raw Prisma errors to the client.

### Services Layer

- All database operations go through the `services/` directory.
- Services accept validated data and return typed results.
- Services handle business logic (price calculations, inventory checks, etc.).
- Route Handlers call services; they do not contain business logic.

### State Management

- **Server state:** Managed by React Server Components and API calls.
- **Client state (Zustand):** Only for UI concerns like cart sidebar open/close, mobile menu state, etc. Not for data that should be server-authoritative.
- **Form state:** React Hook Form.
- **Server data caching in client:** TanStack Query (only if/when needed).

---

## 5. Security Rules

### Authentication

- Auth.js v5 handles session management.
- Registration is a custom API endpoint (Auth.js Credentials does not handle registration).
- Passwords hashed with Argon2id (fallback: bcrypt).
- JWT session strategy (required for Credentials provider).
- Custom callbacks inject `userId` and `role` into JWT/session.
- Never return password hashes in any API response.

### Authorization

Every protected endpoint MUST:

1. Call `auth()` to get the session.
2. Verify the session exists (user is authenticated).
3. Check the user's database-backed role (not just the JWT claim — re-fetch from DB for sensitive operations).
4. Return 401 for unauthenticated requests.
5. Return 403 for unauthorized requests.

```typescript
// Pattern for protected API routes
const session = await auth();
if (!session?.user) return unauthorized();
if (!hasRole(session.user.role, "ADMIN")) return forbidden();
```

### Input Validation

- Validate ALL inputs on the server with Zod.
- Client-side validation is for UX only and NEVER replaces server validation.
- Sanitize strings to prevent XSS.
- Never trust client-submitted prices, totals, roles, or payment statuses.

### Financial Data

- Store all monetary values as `DECIMAL(12,2)` in the database.
- Use string-based or integer (paisa) arithmetic for calculations — never floating-point.
- Recalculate all prices server-side during checkout.
- Store order item prices as snapshots (not references to current product prices).

### Secrets

- All secrets in environment variables.
- `.env` files listed in `.gitignore`.
- `.env.example` contains variable names with empty values only.
- Never hardcode credentials, API keys, or secrets.
- Never log secrets.

---

## 6. Database Rules

### Prisma

- Use Prisma 7 LTS with `provider = "mysql"` for MariaDB compatibility.
- Always use `prisma migrate dev` for development schema changes.
- Always use `prisma migrate deploy` for production.
- Never use `db push` as a substitute for migrations in production.
- Create meaningful migration names: `npx prisma migrate dev --name add_coupon_usage_limits`
- Run `prisma generate` after schema changes.
- Use the singleton Prisma client pattern to avoid connection pool exhaustion in development.

### Transactions

Use database transactions for:

- Order creation (order + order items + inventory + payment)
- Stock adjustments
- Any operation that modifies multiple related records

```typescript
await prisma.$transaction(async (tx) => {
  // All operations in the transaction use `tx`, not `prisma`
});
```

### Soft Deletes vs. Hard Deletes

- Products: Use status field (ACTIVE, DRAFT, ARCHIVED) — never hard delete.
- Orders: Never delete — archive only.
- Users: Use `isActive` flag — never hard delete (preserves order history).
- Cart items, wishlist items: Can be hard deleted.

---

## 7. UI/UX Standards

### Design System

- **Primary background:** Ivory / warm white (`#FAFAF5` or similar)
- **Primary text:** Deep charcoal (`#1A1A1A`)
- **Accent:** Champagne gold (`#C9A96E`) — use sparingly
- **Secondary surfaces:** Warm beige, soft neutral grey
- **Typography:** Serif for headings, sans-serif for body

### Component Guidelines

- Use shadcn/ui as the base; customize with Tailwind.
- All interactive elements must be keyboard accessible.
- All images must have alt text.
- Loading states for async operations.
- Empty states for lists with no data.
- Error states with helpful messages.
- Confirmation dialogs for destructive actions.
- Toast notifications for operation results.

### Responsive Design

- Mobile-first approach.
- Test at 320px, 768px, 1024px, 1440px breakpoints.
- Navigation must be fully functional on mobile.
- Product grids must reflow properly.
- Forms must be usable on small screens.

---

## 8. Testing Requirements

- TypeScript type checking must pass (`npm run typecheck`).
- ESLint must pass (`npm run lint`).
- Production build must succeed (`npm run build`).
- Test authentication flows manually.
- Test checkout flow end-to-end.
- Test admin operations with correct and incorrect roles.
- Test concurrent stock operations.

---

## 9. Documentation Requirements

Keep these files updated as the project evolves:

| File | Update When |
|---|---|
| `PROJECT_BLUEPRINT.md` | Architecture changes |
| `AGENTS.md` | Development rules change |
| `DEVELOPMENT_ROADMAP.md` | Phase completion or scope changes |
| `DECISIONS.md` | Any architectural decision is made |
| `README.md` | Setup instructions change |
| `.env.example` | New environment variables are added |

---

## 10. Deployment Rules

### Hostinger Business Node.js Hosting

- Use standard `npm run build` / `npm run start`.
- 120-second request timeout limit — keep SSR fast.
- Idle process termination — keep cold starts reasonable.
- No persistent WebSockets or background workers.
- Set all environment variables in hPanel.
- Run `prisma migrate deploy` as part of the build process.
- Never run destructive database commands on production without a backup.

### Environment Separation

- `development` — Local machine with local MariaDB
- `production` — Hostinger with Hostinger MariaDB

Never use a development database URL in production or vice versa.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
