# AMEER PERFUMES

> **Luxury Fragrance E-Commerce Platform**
> Target Market: Pakistan | Currency: PKR (Rs.)

---

## Overview

Ameer Perfumes is a full-stack luxury perfume e-commerce web application engineered for the Pakistani market. Built with Next.js 16 App Router, TypeScript, Tailwind CSS, Prisma 7 with MariaDB/MySQL, and Auth.js v5.

## Key Features

- **Storefront:** Refined luxury aesthetic (Ivory, Deep Charcoal, Champagne Gold), responsive catalog, variant-level fragrance options (30ml, 50ml, 100ml).
- **Authentication:** Auth.js v5 credentials-based authentication with secure JWT sessions and RBAC (Customer, Staff, Manager, Admin).
- **Checkout & Orders:** Server-side price recalculation, atomic transactions, Cash on Delivery (COD), Bank Transfer, JazzCash, and Easypaisa payment support.
- **Media Management:** Cloudinary integration with signed uploads and CDN delivery.
- **Admin Dashboard:** Order fulfillment, variant inventory tracking, coupon management, audit logs, and sales metrics.

## Tech Stack

- **Framework:** Next.js 16 (App Router with Turbopack)
- **Language:** TypeScript 5 (Strict Mode)
- **Styling:** Tailwind CSS 4
- **ORM:** Prisma 7 LTS (`mysql` provider for MariaDB)
- **Authentication:** Auth.js v5 (next-auth@5)
- **Validation:** Zod
- **Form Handling:** React Hook Form + Resolvers
- **Client State:** Zustand
- **Media CDN:** Cloudinary SDK
- **Icons & Toasts:** Lucide React & Sonner

## Project Structure

```
src/
  app/              # Next.js App Router (storefront, auth, admin, api)
    (store)/        # Public customer storefront routes
    (auth)/         # Authentication pages (login, register)
    admin/          # Administrator dashboard routes
    api/            # REST API Route Handlers
  components/       # Reusable React components
    ui/             # Primitives & shadcn design components
    layout/         # Navigation, header, footer, shell
    storefront/     # Hero, collections, reviews, marketing
    products/       # Product cards, grids, variant selectors
    admin/          # Data tables, stats, forms
  lib/              # Utilities, environment validation, auth config, helpers
  services/         # Business logic layer (DB queries, operations)
  hooks/            # Custom React hooks
  stores/           # Zustand client UI stores
  types/            # Shared TypeScript type definitions
```

## Getting Started

### Prerequisites

- Node.js >= 20.x (tested on v24.21)
- npm >= 10.x
- MariaDB or MySQL 8.x database

### Local Setup

1. **Clone the repository and install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your database and API credentials
   ```

3. **Database initialization (Prisma):**
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

4. **Run development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

- `npm run dev`: Start Next.js development server with Turbopack
- `npm run build`: Create optimized production build
- `npm run start`: Start production server
- `npm run lint`: Run ESLint checks
- `npm run typecheck`: Run TypeScript compilation check (`tsc --noEmit`)

## Documentation

- `PROJECT_BLUEPRINT.md`: Comprehensive system architecture and data model design
- `AGENTS.md`: Permanent development guidelines, coding standards, and security constraints
- `DEVELOPMENT_ROADMAP.md`: Multi-phase execution roadmap and deliverables
- `DECISIONS.md`: Architectural Decision Records (ADRs)
