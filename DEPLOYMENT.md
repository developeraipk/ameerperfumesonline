# DEPLOYMENT.md — Hostinger Production Deployment Guide

> **Project:** Ameer Perfumes  
> **Target Environment:** Hostinger Business Node.js Hosting  
> **Database:** Hostinger Cloud / Local MariaDB (MySQL-compatible)  
> **Framework:** Next.js 16 (App Router) + TypeScript + Prisma 7 LTS  
> **Primary Currency:** Pakistani Rupee (PKR `Rs.`)  
> **Updated:** 2026-11-02  

---

## 1. Hostinger Hosting Architecture Overview

Hostinger Business Web Hosting provides a managed Node.js environment powered by CloudLinux and Phusion Passenger / Node.js selector. To ensure high reliability within Hostinger's constraints:

- **Node.js Version:** Use **Node.js 20.x LTS** or **Node.js 22.x LTS** (configured in Hostinger hPanel &rarr; Node.js).
- **Execution Mode:** Next.js can be deployed either using the self-contained `standalone` build (`.next/standalone/server.js`) or via standard `npm run build` and `npm run start`.
- **Request Timeout:** Hostinger imposes a **120-second request timeout**. All API route handlers are optimized for sub-second execution with connection pooling and cached static assets.
- **Process Recycling:** Idle worker processes may be terminated during low traffic. The singleton Prisma client connection pattern (`src/lib/prisma.ts`) gracefully handles reconnects on cold start.
- **WebSockets / Workers:** Persistent background workers and WebSockets are avoided as per project architecture rules; all periodic tasks use standard cron or transactional event-driven triggers.

---

## 2. Pre-Deployment Checklist

Before deploying to Hostinger, ensure you have:

- [ ] Hostinger Business Web Hosting account with domain pointed (`ameerperfumes.pk` or similar).
- [ ] Active SSL certificate issued and forced HTTPS enabled in hPanel.
- [ ] Hostinger MariaDB database created via hPanel &rarr; Databases.
- [ ] Cloudinary account configured with cloud name, API key, and API secret.
- [ ] Generated a cryptographically secure 64-character secret for `AUTH_SECRET`:
  ```bash
  openssl rand -base64 32
  ```
- [ ] Verified local repository build passes cleanly:
  ```bash
  npm run typecheck
  npm run lint
  npm run build
  ```

---

## 3. Hostinger Database Setup

### 3.1. Create MariaDB Database in hPanel

1. Log in to **Hostinger hPanel**.
2. Navigate to **Databases** &rarr; **Management**.
3. Create a new MariaDB database:
   - **Database Name:** `u123456789_ameer` (prefix assigned by Hostinger)
   - **Username:** `u123456789_admin`
   - **Password:** Generate a strong random password (e.g., 24+ characters).
4. Note your database credentials. Hostinger MariaDB runs locally on `127.0.0.1:3306` relative to the Node.js application process.

### 3.2. MariaDB Production Connection String

Construct your `DATABASE_URL` for Hostinger:

```env
DATABASE_URL="mysql://u123456789_admin:YourStrongPassword@127.0.0.1:3306/u123456789_ameer"
```

> **Important:** Hostinger MariaDB does not permit remote access from outside Hostinger's network by default. Run database migrations via SSH terminal or the deployment script described below.

---

## 4. Production Environment Variables

Configure the following environment variables in **Hostinger hPanel &rarr; Node.js &rarr; Environment Variables** or via `.env.production` (never commit real credentials to Git):

```env
# Application Environment
NODE_ENV=production
NEXTAUTH_URL=https://ameerperfumes.pk
NEXT_PUBLIC_APP_URL=https://ameerperfumes.pk

# NextAuth v5 Authentication
AUTH_SECRET="your-generated-64-character-hex-or-base64-secret"

# Hostinger MariaDB Database
DATABASE_URL="mysql://u123456789_admin:YourStrongPassword@127.0.0.1:3306/u123456789_ameer"

# Cloudinary CDN Configuration
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"

# Security Salts & Initial Admin Provisioning (Run once)
INITIAL_ADMIN_EMAIL="concierge@ameerperfumes.pk"
INITIAL_ADMIN_PASSWORD="SecureRoyalPassword2026!"
```

---

## 5. Deployment Options on Hostinger

### Option A: Standard Node.js Deployment (Recommended)

1. **Connect via SSH:**
   Connect to your Hostinger server using SSH or Git integration in hPanel:
   ```bash
   ssh -p 65002 u123456789@your-hostinger-ip
   cd public_html
   ```

2. **Clone or Pull Application:**
   ```bash
   git clone https://github.com/your-username/ameer-perfumes.git .
   ```

3. **Install Production Dependencies:**
   ```bash
   npm ci
   ```

4. **Deploy Database Migrations:**
   Always use `prisma migrate deploy` in production (never `db push`):
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```

5. **Seed Catalog & Initial Data (First run only):**
   ```bash
   npx tsx prisma/seed.ts
   npx tsx scripts/setup-admin.ts
   ```

6. **Build Next.js Application:**
   ```bash
   npm run build
   ```

7. **Configure Hostinger Node.js Application Manager:**
   - **Node.js version:** `20.x` or `22.x`
   - **Application root:** `/home/u123456789/public_html`
   - **Application startup file:** `node_modules/next/dist/bin/next`
   - **Application startup arguments:** `start` (or start port specified by Hostinger, e.g., `-p 3000`)
   - Click **Restart** in hPanel.

---

### Option B: Next.js Standalone Build (`output: "standalone"`)

The project is configured with `output: "standalone"` in `next.config.ts`, generating a minimal, self-contained bundle at `.next/standalone`.

1. After `npm run build`, copy static files into standalone directory:
   ```bash
   cp -r public .next/standalone/public
   cp -r .next/static .next/standalone/.next/static
   ```

2. Point Hostinger Node.js application startup file to:
   - **Application root:** `/home/u123456789/public_html/.next/standalone`
   - **Application startup file:** `server.js`
   - Click **Restart** in hPanel.

---

## 6. Hostinger Performance Optimization

1. **Gzip / Brotli Compression:**
   Hostinger's Nginx reverse proxy automatically compresses text, JSON, and SVG assets.
2. **Cloudinary CDN Caching:**
   All product imagery is hosted and globally cached by Cloudinary. Next.js image optimization is pre-configured with `res.cloudinary.com` remote patterns.
3. **Database Connection Pool Tuning:**
   MariaDB connection limits on Hostinger Business packages typically allow 30–50 concurrent database connections. The singleton client in `src/lib/prisma.ts` limits pool sizing to prevent exhaustion:
   ```env
   DATABASE_URL="mysql://user:pass@127.0.0.1:3306/db?connection_limit=10&pool_timeout=20"
   ```

---

## 7. Post-Deployment Verification Runbook

Immediately after deployment, execute the following smoke tests:

1. **Healthcheck Endpoint:**
   ```bash
   curl -I https://ameerperfumes.pk/api/health
   ```
   *Expected Response:* `HTTP/2 200 OK` with JSON `{"status":"ok","database":"connected"}`.

2. **Catalog Browsing:**
   - Visit `https://ameerperfumes.pk/shop` &rarr; verify category facets and fragrances render.
   - Click a perfume (e.g. `/products/oud-royale`) &rarr; verify 30ml/50ml/100ml price updates.

3. **Authentication Smoke Test:**
   - Log into `/login` with initial admin credentials.
   - Access `/admin` &rarr; confirm KPI metrics, inventory counts, and recent orders display without 500 errors.

4. **Checkout Smoke Test:**
   - Add a 30ml vial to cart, proceed to `/checkout`.
   - Submit a test COD order to Karachi &rarr; verify order confirmation page generates valid `AMEER-YYYYMMDD-XXXX` tracking reference.
   - Look up order in `/track-order` using order number and recipient phone.

5. **Admin Reconciliation:**
   - Open `/admin/orders` &rarr; locate test order.
   - Transition to `CONFIRMED` &rarr; `SHIPPED` with test tracking number.
   - View `/admin/orders/[id]/invoice` &rarr; verify royal invoice formatting and print dialog.

---

## 8. Rollback Procedures

If an unexpected error occurs following a deployment:

1. **Code Rollback:**
   ```bash
   git checkout <previous-commit-hash>
   npm run build
   # Restart application in hPanel
   ```

2. **Database Migration Rollback:**
   Prisma does not run automatic down-migrations. If a migration needs reversal:
   - Restore database from the pre-deployment snapshot (see `BACKUP_AND_RECOVERY.md`).
   - Re-deploy previous schema with `npx prisma migrate deploy`.
