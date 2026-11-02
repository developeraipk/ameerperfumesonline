# SECURITY.md — Ameer Perfumes Security Architecture & Controls

> **Project:** Ameer Perfumes  
> **Classification:** Production Security Specification  
> **Last Security Audit:** 2026-11-02  
> **Audit Status:** Passed (16/16 Security & Integration Scenarios Verified)  

---

## 1. Security Architecture & Threat Model

Ameer Perfumes enforces defense-in-depth across the application lifecycle. Security mechanisms operate at every layer:

```
+-------------------------------------------------------------------------+
|                              USER BROWSER                               |
|   HTTPS Strict Transport Security (HSTS) | Signed Uploads | CSRF Tokens  |
+-------------------------------------------------------------------------+
                                    |
                                    v
+-------------------------------------------------------------------------+
|                         NEXT.JS APP ROUTER                              |
|   Auth.js v5 JWT Session | Rate Limiting | Zod Input Validation         |
+-------------------------------------------------------------------------+
                                    |
                                    v
+-------------------------------------------------------------------------+
|                        BUSINESS SERVICES LAYER                          |
|   Live DB RBAC Check | Authoritative Recalculation | Idempotency Dedupe |
+-------------------------------------------------------------------------+
                                    |
                                    v
+-------------------------------------------------------------------------+
|                         MARIADB DATABASE                                |
|   Prisma Parameterized Queries | Atomic Transactions | Audit Logging   |
+-------------------------------------------------------------------------+
```

---

## 2. Authentication & Credential Security

### 2.1. Password Hashing & Salts

- Passwords are encrypted using **bcrypt** with **12 salt rounds** (`src/lib/password.ts`).
- Computational cost ensures brute-force resistance against modern GPU dictionaries.
- Verification employs constant-time string comparisons (`bcrypt.compare`) preventing timing attacks.

### 2.2. Zero Exposure Rule

- Password hashes are **never returned** in any API response or serialized user object.
- Database queries selecting user records for client consumption explicitly exclude the `password` column via `select` projections.

### 2.3. Account Suspension & Inactive Verification

- Accounts flagged `isActive: false` are immediately rejected during credentials authorization (`authorize()` callback in `src/auth.ts`).
- Subsequent requests with existing JWTs verify the user's active status against MariaDB.

---

## 3. Authorization & Role-Based Access Control (RBAC)

The application defines 4 distinct administrative and customer roles:

| Role | Permissions | Access Scope |
|---|---|---|
| `CUSTOMER` | Place orders, track deliveries, manage personal addresses, write reviews | Public storefront & `/account` |
| `STAFF` | View orders, update fulfillment tracking, manage stock quantities | `/admin/orders`, `/admin/inventory` |
| `MANAGER` | All staff abilities + review moderation, customer profiles, coupon management | `/admin/customers`, `/admin/coupons` |
| `ADMIN` | Unrestricted access: store settings, shipping zones, staff roles, reports | All `/admin/*` routes |

### 3.1. Live Database Re-Verification

- To mitigate privilege retention via stale JWT tokens, all sensitive operations (`requireAdmin`, `requireStaff` in `src/lib/auth-utils.ts`) **query MariaDB directly** for the user's current role and `isActive` state on every request.
- Demoting or deactivating an admin or staff member takes effect instantaneously without waiting for token expiration.

---

## 4. Financial Integrity & Transaction Safety

### 4.1. Server-Authoritative Recalculation

- Client-submitted totals, subtotals, item prices, or discounts are **completely ignored**.
- `OrderService.calculateOrderQuote` looks up active catalog prices from MariaDB.
- All monetary arithmetic utilizes `DECIMAL(12,2)` types in MariaDB and exact two-decimal precision in JavaScript to eliminate IEEE 754 floating-point rounding errors.

### 4.2. Double-Spending & Idempotency Protection

- Checkouts require a client-generated UUID `idempotencyKey` stored with a unique database index.
- If a customer repeatedly clicks "Place Order" or a connection drops, the second request retrieves the initial order without double-charging or deducting stock twice.

### 4.3. Atomic Database Transactions

- Order placement (`OrderService.createOrder`) executes inside `prisma.$transaction(async (tx) => ...)`.
- If variant stock deduction fails or inventory oversells, the entire transaction rolls back completely: no orphaned orders, no negative inventory.

---

## 5. Input Validation & Injection Prevention

### 5.1. SQL Injection Prevention

- The application uses **Prisma 7 LTS ORM** with `@prisma/adapter-mariadb`.
- All queries are parameterized at the driver level; raw concatenated SQL strings are strictly prohibited.

### 5.2. Strict Server-Side Validation via Zod

- Every Next.js Route Handler validates request bodies, search query parameters, and URL slugs through Zod schemas prior to calling service layer functions.
- Untyped or malicious payload attributes are stripped by Zod (`z.object({...}).strict()` or schema parsing).

### 5.3. Cross-Site Scripting (XSS)

- Next.js and React escape all rendered variables by default.
- No `dangerouslySetInnerHTML` is used for user-submitted content (customer reviews, addresses, or order notes).

---

## 6. Media Asset & Cloudinary Upload Security

- Direct browser uploads to Cloudinary are protected by **server-generated HMAC-SHA1 signatures** (`POST /api/upload/sign`).
- Uploads require authenticated `STAFF` or `ADMIN` sessions; anonymous users cannot generate signatures.
- The `CLOUDINARY_API_SECRET` resides strictly server-side in environment variables and is never transmitted to the browser.
- Image deletions (`DELETE /api/upload`) require `ADMIN` role authentication.

---

## 7. Rate Limiting & DoS Mitigation

- In-memory sliding-window rate limiters (`src/lib/rate-limit.ts`) protect authentication and checkout endpoints:
  - `POST /api/auth/register`: 5 attempts per 15 minutes per IP.
  - `POST /api/checkout`: 10 attempts per minute per IP.
  - `POST /api/coupons/validate`: 20 requests per minute per IP.
- Rate-limiting headers (`Retry-After`, `X-RateLimit-*`) inform clients when thresholds are exceeded.

---

## 8. Incident Response & Security Contacts

If you discover a security vulnerability within Ameer Perfumes:

1. **Do not open a public GitHub issue.**
2. Email the development and security team directly at: `security@ameerperfumes.pk`
3. Provide steps to reproduce, affected endpoints, and severity classification.
4. Security patches will be prioritized and deployed within 24–48 hours.
