# AUTHENTICATION & ROLE-BASED ACCESS CONTROL (RBAC) — AMEER PERFUMES

> **Framework:** Auth.js v5 (`next-auth@5`)
> **Strategy:** Credentials Provider with JWT Sessions
> **Password Encryption:** bcrypt (12 Salt Rounds)
> **Target System:** MariaDB / MySQL 8.0+

---

## 1. Authentication Architecture

In accordance with [PROJECT_BLUEPRINT.md](file:///c:/xamp/htdocs/Ameer Perfumes/PROJECT_BLUEPRINT.md) and [AGENTS.md](file:///c:/xamp/htdocs/Ameer Perfumes/AGENTS.md), authentication uses **Auth.js v5** configured specifically for email/password credentials with JSON Web Token (`jwt`) session management.

### Key Decisions & Strategy:
1. **Separation of Registration and Authentication:**
   - Auth.js Credentials provider does not handle user creation.
   - Registration is handled by a dedicated Route Handler (`POST /api/auth/register`) validated strictly with Zod schemas.
   - Passwords are salted and hashed using `bcrypt` (12 rounds) before database insertion.
   - API responses strictly omit password hashes.
2. **Stateless JWT Sessions:**
   - User ID, Email, Role, and Phone are embedded into the JWT token during sign-in.
   - Session duration is configured for 30 days (`maxAge: 30 * 24 * 60 * 60`).
3. **Database Role Re-Verification:**
   - While the JWT carries the user's role for low-risk UI rendering, all sensitive administrative operations (`requireAdmin()`, `requireRole()`) re-fetch the user's live role and `isActive` flag directly from MariaDB.
   - Revoked privileges or deactivated accounts take effect immediately without waiting for JWT expiration.

---

## 2. Role-Based Access Control (RBAC) Matrix

| Capability | CUSTOMER | STAFF | MANAGER | ADMIN |
|---|:---:|:---:|:---:|:---:|
| Browse Catalog & Reviews | ✅ | ✅ | ✅ | ✅ |
| Place Orders & View Own History | ✅ | ✅ | ✅ | ✅ |
| Manage Own Profile & Addresses | ✅ | ✅ | ✅ | ✅ |
| View Customer Orders & Packing Lists | ❌ | ✅ | ✅ | ✅ |
| Update Order Fulfillment Status | ❌ | ✅ | ✅ | ✅ |
| Record Inventory Adjustments | ❌ | ✅ | ✅ | ✅ |
| Manage Products, Categories, Variants | ❌ | ❌ | ✅ | ✅ |
| Create & Manage Discount Coupons | ❌ | ❌ | ✅ | ✅ |
| Manage Staff Accounts & Assign Roles | ❌ | ❌ | ❌ | ✅ |
| Store Settings & Audit Logs | ❌ | ❌ | ❌ | ✅ |
| Access Financial Reports & Revenue Metrics | ❌ | ❌ | ❌ | ✅ |

---

## 3. Server-Side Protection Pattern

Every protected Next.js Route Handler or Server Action uses the reusable authorization utilities in `src/lib/auth-utils.ts`:

```typescript
import { requireAdmin, requireAuth, requireRole } from "@/lib/auth-utils";
import { apiSuccess } from "@/lib/api-response";

export async function GET() {
  // 1. Strictly authenticate and verify role from MariaDB:
  const admin = await requireAdmin();

  // 2. Execute privileged operation:
  return apiSuccess({ message: `Welcome Admin ${admin.email}` });
}
```

---

## 4. First-Admin Provisioning

To prevent hardcoded admin credentials in source code or migrations, a dedicated CLI setup tool is provided:

```bash
# Syntax:
npm run setup:admin <email> <password> [name]

# Example:
npm run setup:admin admin@ameerperfumes.pk "SuperSecretPass2026!" "Master Admin"
```

The script will safely create or elevate the designated user to the `ADMIN` role with an encrypted password hash.

---

## 5. Security Measures Implemented

1. **Password Safety:** High-workfactor bcrypt with 12 salt rounds; plaintext passwords are never persisted or logged.
2. **Account Enumeration Defense:** Generic error messages (`"Invalid email or password"`) on failed sign-in attempts.
3. **Sliding-Window Rate Limiting:** Registration and authentication endpoints are throttled to prevent brute-force attacks (`src/lib/rate-limit.ts`).
4. **Soft Deactivation:** Deactivated users (`isActive: false`) are immediately blocked by both the authentication provider and API authorization checks.
5. **CSRF & Cookie Protection:** Handled automatically by Auth.js with secure, HTTP-only SameSite cookies.
