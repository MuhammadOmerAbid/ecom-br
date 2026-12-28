<div align="center">

# ⚙️ Decor — Backend API

**REST API, database schema, and business logic services for the Decor home décor e-commerce platform.**

[![CI](https://github.com/MuhammadOmerAbid/ecom-br/actions/workflows/ci.yml/badge.svg)](https://github.com/MuhammadOmerAbid/ecom-br/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Node](https://img.shields.io/badge/Node.js-%3E%3D18.x-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Prisma](https://img.shields.io/badge/Prisma-5.x-2D3748?logo=prisma&logoColor=white)](https://prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://postgresql.org)

[API Docs](#api-endpoints) · [Report Bug](https://github.com/MuhammadOmerAbid/ecom-br/issues/new?template=bug_report.md) · [Request Feature](https://github.com/MuhammadOmerAbid/ecom-br/issues/new?template=feature_request.md) · [Frontend Repo](https://github.com/MuhammadOmerAbid/ecom-fr)

</div>

---

## Table of Contents

- [About](#about)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Database Setup](#database-setup)
  - [Running Locally](#running-locally)
- [API Endpoints](#api-endpoints)
- [Database Schema](#database-schema)
- [Service Layer](#service-layer)
- [Security](#security)
- [Scripts](#scripts)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

---

## About

`ecom-br` is the **API and data layer** of the Decor e-commerce platform. It exposes a REST API via Next.js 14 Route Handlers, manages the PostgreSQL database through Prisma ORM, and contains all domain service modules — inventory management, order processing, pricing, and transactional notifications.

All stock mutations (customer purchases, manual adjustments, CSV imports) are atomic database transactions with row-level locking to prevent inventory oversell race conditions. Stripe webhooks drive order lifecycle events so no order is ever lost due to transient network failures.

> **Related repository:** [`ecom-fr`](https://github.com/MuhammadOmerAbid/ecom-fr) — Next.js storefront and admin UI.

---

## Tech Stack

| Category       | Technology          | Purpose                                                  |
|----------------|---------------------|----------------------------------------------------------|
| Framework      | Next.js 14          | Route Handlers as REST endpoints; serverless deployment  |
| Language       | TypeScript 5.x      | End-to-end type safety                                   |
| ORM            | Prisma 5.x          | Type-safe DB access; schema migrations                   |
| Database       | PostgreSQL 16        | Relational store — Neon or Supabase managed hosting     |
| Auth           | NextAuth.js v5      | JWT sessions, Google OAuth, role-based middleware        |
| Payments       | Stripe              | PaymentIntents, webhooks, refunds, idempotency keys      |
| Media          | Cloudinary          | Image upload, CDN, on-the-fly transformations            |
| Email          | Resend + React Email| Transactional emails via typed React templates           |
| Hosting        | Vercel              | Serverless functions; auto-scaling; global CDN           |
| Validation     | Zod                 | Runtime schema validation on all API request bodies      |

---

## Project Structure

```text
ecom-br/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   ├── feature_request.md
│   │   └── config.yml
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/
│       └── ci.yml
├── app/
│   └── api/                            # REST route handlers
│       ├── auth/[...nextauth]/route.ts
│       ├── products/
│       │   ├── route.ts                # GET (list), POST (create)
│       │   └── [id]/route.ts           # GET, PUT, DELETE
│       ├── categories/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── variants/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── inventory/
│       │   ├── route.ts                # GET all stock
│       │   ├── [variantId]/route.ts    # GET/PUT single variant
│       │   ├── adjust/route.ts         # POST manual adjustment
│       │   ├── import/route.ts         # POST CSV bulk import
│       │   └── audit/route.ts          # GET audit log
│       ├── cart/
│       │   ├── route.ts
│       │   └── [itemId]/route.ts
│       ├── orders/
│       │   ├── route.ts
│       │   └── [id]/
│       │       ├── route.ts
│       │       ├── status/route.ts     # PUT status advance
│       │       └── refund/route.ts     # POST refund
│       ├── checkout/
│       │   ├── intent/route.ts         # POST create PaymentIntent
│       │   └── confirm/route.ts        # POST confirm order
│       ├── webhooks/stripe/route.ts    # Stripe webhook handler
│       ├── discounts/
│       │   ├── route.ts
│       │   ├── [id]/route.ts
│       │   └── validate/route.ts
│       ├── users/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── reports/
│       │   ├── revenue/route.ts
│       │   ├── inventory/route.ts
│       │   └── export/route.ts         # CSV download
│       └── search/route.ts
├── prisma/
│   ├── schema.prisma                   # Canonical DB schema
│   ├── seed.ts                         # Dev seed script
│   └── migrations/                     # Prisma migration history
├── services/                           # Domain business logic
│   ├── inventory.service.ts
│   ├── order.service.ts
│   ├── cart.service.ts
│   ├── pricing.service.ts
│   ├── notification.service.ts
│   └── media.service.ts
├── emails/                             # React Email templates
│   ├── OrderConfirmation.tsx
│   ├── ShippingUpdate.tsx
│   └── LowStockAlert.tsx
├── lib/
│   ├── prisma.ts                       # Prisma client singleton
│   ├── auth.ts                         # NextAuth config
│   ├── stripe.ts                       # Stripe client
│   ├── cloudinary.ts                   # Cloudinary config
│   └── resend.ts                       # Resend email client
├── middleware.ts                       # Server-side RBAC
├── types/                              # Shared TypeScript types + Zod schemas
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
└── SECURITY.md
```

---

## Getting Started

### Prerequisites

- **Node.js** >= 18.x — [Download](https://nodejs.org)
- **npm** >= 9.x or **yarn** >= 1.22
- **PostgreSQL** database — local install or managed ([Neon](https://neon.tech) / [Supabase](https://supabase.com))
- **Stripe** account — [Sign up](https://dashboard.stripe.com/register)
- **Cloudinary** account — [Sign up](https://cloudinary.com)
- **Resend** account — [Sign up](https://resend.com)

### Installation

```bash
git clone https://github.com/MuhammadOmerAbid/ecom-br.git
cd ecom-br
npm install
```

### Environment Variables

```bash
cp .env.example .env
```

| Variable                  | Required | Description                                              |
|---------------------------|----------|----------------------------------------------------------|
| `DATABASE_URL`            | Yes      | PostgreSQL connection string                             |
| `NEXTAUTH_URL`            | Yes      | App base URL (e.g. `http://localhost:3001`)              |
| `NEXTAUTH_SECRET`         | Yes      | Random 32-char string — `openssl rand -base64 32`        |
| `GOOGLE_CLIENT_ID`        | Yes      | Google OAuth client ID                                   |
| `GOOGLE_CLIENT_SECRET`    | Yes      | Google OAuth client secret                               |
| `STRIPE_SECRET_KEY`       | Yes      | Stripe secret key (`sk_test_...`)                        |
| `STRIPE_WEBHOOK_SECRET`   | Yes      | Stripe webhook signing secret (`whsec_...`)              |
| `CLOUDINARY_CLOUD_NAME`   | Yes      | Cloudinary cloud name                                    |
| `CLOUDINARY_API_KEY`      | Yes      | Cloudinary API key                                       |
| `CLOUDINARY_API_SECRET`   | Yes      | Cloudinary API secret                                    |
| `RESEND_API_KEY`          | Yes      | Resend API key (`re_...`)                                |
| `EMAIL_FROM`              | Yes      | Sender address (e.g. `noreply@yourdomain.com`)           |
| `NEXT_PUBLIC_APP_URL`     | Yes      | Frontend URL for CORS and email links                    |

> **Never commit `.env`.** All production secrets are managed in Vercel environment variables.

### Database Setup

```bash
# Apply schema to the database (first-time or after schema changes)
npx prisma migrate dev --name init

# Open Prisma Studio GUI to inspect data
npx prisma studio

# Seed development data (admin user, sample categories)
npx prisma db seed
```

### Running Locally

```bash
npm run dev
```

API available at [http://localhost:3001/api](http://localhost:3001/api).

To receive Stripe webhooks locally, run the Stripe CLI in a second terminal:

```bash
stripe listen --forward-to localhost:3001/api/webhooks/stripe
```

---

## API Endpoints

All endpoints return JSON. Authentication uses NextAuth JWT session cookies. Role validation is enforced server-side in middleware — never client-side only.

### Products

| Method | Endpoint              | Auth   | Description                        |
|--------|-----------------------|--------|------------------------------------|
| GET    | `/api/products`       | Public | List active products (filterable)  |
| POST   | `/api/products`       | Staff  | Create product                     |
| GET    | `/api/products/:id`   | Public | Get product by ID or slug          |
| PUT    | `/api/products/:id`   | Staff  | Update product                     |
| DELETE | `/api/products/:id`   | Admin  | Archive product (soft delete)      |

### Inventory

| Method | Endpoint                        | Auth  | Description                         |
|--------|---------------------------------|-------|-------------------------------------|
| GET    | `/api/inventory`                | Staff | All variants with stock levels      |
| GET    | `/api/inventory/:variantId`     | Staff | Stock for a specific variant        |
| PUT    | `/api/inventory/:variantId`     | Staff | Update reorder point / qty          |
| POST   | `/api/inventory/adjust`         | Staff | Manual adjustment with reason code  |
| POST   | `/api/inventory/import`         | Admin | Bulk stock update via CSV           |
| GET    | `/api/inventory/audit`          | Admin | Paginated immutable audit log       |

### Orders

| Method | Endpoint                        | Auth         | Description                     |
|--------|---------------------------------|--------------|---------------------------------|
| GET    | `/api/orders`                   | Staff        | List all orders (filterable)    |
| POST   | `/api/orders`                   | Customer     | Place order (post-payment)      |
| GET    | `/api/orders/:id`               | Owner, Staff | Order detail                    |
| PUT    | `/api/orders/:id/status`        | Staff        | Advance order status            |
| POST   | `/api/orders/:id/refund`        | Admin        | Initiate full or partial refund |

### Checkout

| Method | Endpoint                      | Auth    | Description                      |
|--------|-------------------------------|---------|----------------------------------|
| POST   | `/api/checkout/intent`        | Any     | Create Stripe PaymentIntent      |
| POST   | `/api/checkout/confirm`       | Any     | Confirm order after payment      |
| POST   | `/api/webhooks/stripe`        | Stripe  | Handle Stripe webhook events     |

### Discounts

| Method | Endpoint                      | Auth  | Description                          |
|--------|-------------------------------|-------|--------------------------------------|
| GET    | `/api/discounts`              | Admin | List all codes with usage stats      |
| POST   | `/api/discounts`              | Admin | Create discount code                 |
| PUT    | `/api/discounts/:id`          | Admin | Update or deactivate a code          |
| POST   | `/api/discounts/validate`     | Any   | Validate a code at checkout          |

### Reports

| Method | Endpoint                      | Auth  | Description                              |
|--------|-------------------------------|-------|------------------------------------------|
| GET    | `/api/reports/revenue`        | Admin | Revenue by day / week / month, by category |
| GET    | `/api/reports/inventory`      | Admin | Stock value, slow-movers, turnover rate  |
| GET    | `/api/reports/export`         | Admin | Orders CSV download for a date range     |

---

## Database Schema

Managed exclusively via **Prisma Migrate** — no ad-hoc schema edits. All tables include `created_at` and `updated_at`.

```prisma
model User {
  id           String         @id @default(cuid())
  email        String         @unique
  passwordHash String?
  name         String?
  role         Role           @default(CUSTOMER)
  orders       Order[]
  addresses    Address[]
  wishlist     WishlistItem[]
  cart         Cart?
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt
}

model Product {
  id          String           @id @default(cuid())
  name        String
  slug        String           @unique
  description String
  categoryId  String
  category    Category         @relation(fields: [categoryId], references: [id])
  isActive    Boolean          @default(false)
  isArchived  Boolean          @default(false)
  tags        String[]
  images      ProductImage[]
  variants    ProductVariant[]
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt
}

model ProductVariant {
  id             String           @id @default(cuid())
  productId      String
  product        Product          @relation(fields: [productId], references: [id])
  sku            String           @unique
  color          String?
  size           String?
  material       String?
  price          Decimal
  compareAtPrice Decimal?
  inventory      InventoryRecord?
  orderItems     OrderItem[]
  wishlistItems  WishlistItem[]
  cartItems      CartItem[]
}

model InventoryRecord {
  id           String           @id @default(cuid())
  variantId    String           @unique
  variant      ProductVariant   @relation(fields: [variantId], references: [id])
  quantity     Int              @default(0)
  reorderPoint Int              @default(5)
  reorderQty   Int              @default(20)
  adjustments  InventoryAudit[]
}

model InventoryAudit {
  id               String          @id @default(cuid())
  inventoryId      String
  inventory        InventoryRecord @relation(fields: [inventoryId], references: [id])
  userId           String
  changeAmount     Int
  resultingBalance Int
  reason           String
  source           AuditSource
  createdAt        DateTime        @default(now())
}

model Order {
  id                String      @id @default(cuid())
  userId            String?
  guestEmail        String?
  status            OrderStatus @default(PENDING)
  total             Decimal
  stripePaymentId   String?
  shippingAddressId String
  trackingNumber    String?
  carrier           String?
  discountCode      String?
  discountAmount    Decimal?
  items             OrderItem[]
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
}

enum Role         { CUSTOMER STAFF ADMIN }
enum OrderStatus  { PENDING PROCESSING SHIPPED DELIVERED CANCELLED REFUNDED }
enum AuditSource  { ORDER MANUAL CSV_IMPORT }
enum DiscountType { PERCENTAGE FIXED }
```

---

## Service Layer

Business logic lives in `services/` — route handlers delegate to services, never implement domain logic directly.

| Service                    | Responsibilities                                                                 |
|----------------------------|----------------------------------------------------------------------------------|
| `inventory.service.ts`     | Atomic stock decrement (row-level lock), manual adjustments, CSV import, low-stock alerts |
| `order.service.ts`         | Order creation in transaction, status state machine, cancellation, Stripe refunds |
| `cart.service.ts`          | Guest cart merge on login, stock validation before checkout                      |
| `pricing.service.ts`       | Discount code validation, order total calculation (subtotal + shipping + discount) |
| `notification.service.ts`  | Triggered emails via Resend — order confirmation, shipping update, low-stock alert |
| `media.service.ts`         | Cloudinary upload, delete, reorder, URL generation                               |

---

## Security

| Concern                  | Implementation                                                                    |
|--------------------------|-----------------------------------------------------------------------------------|
| Route protection         | Server-side `middleware.ts` — role validated from JWT on every request            |
| SQL injection            | Prisma parameterised queries only — zero raw SQL in application code              |
| Payment data             | Stripe Elements only — card data never reaches this server                        |
| Webhook authenticity     | `stripe.webhooks.constructEvent()` signature verification on every event          |
| Password hashing         | bcrypt with cost factor ≥ 12                                                     |
| Rate limiting            | Max 10 login attempts per IP per 15 minutes on `/api/auth/*`                     |
| Input validation         | Zod schema on all request bodies at the route level                               |
| Secrets                  | Environment variables only — never hardcoded or committed                         |
| CORS                     | Restricted to the storefront's own domain                                         |
| HTTPS                    | Enforced by Vercel; HTTP redirected automatically                                 |

---

## Scripts

| Command                   | Description                                   |
|---------------------------|-----------------------------------------------|
| `npm run dev`             | Start development server (port 3001)          |
| `npm run build`           | Production build                              |
| `npm start`               | Start production server                       |
| `npm run lint`            | Run ESLint                                    |
| `npm run format`          | Run Prettier formatter                        |
| `npm run test`            | Run unit and integration tests                |
| `npm run typecheck`       | Run TypeScript compiler check                 |
| `npx prisma migrate dev`  | Create and apply a new migration              |
| `npx prisma migrate deploy` | Apply migrations in production (CI/CD)      |
| `npx prisma studio`       | Open Prisma Studio database GUI               |
| `npx prisma db seed`      | Seed development data                         |

---

## Deployment

Deployed to **Vercel** (serverless). Database hosted on **Neon** or **Supabase**.

| Branch  | Environment | URL                                    |
|---------|-------------|----------------------------------------|
| `main`  | Production  | `https://api.decor.yourdomain.com`     |
| `dev`   | Staging     | `https://api.staging.decor.yourdomain.com` |
| `feat/*`| Preview     | Auto-generated per PR                  |

Migrations run automatically in CI before each production deploy:

```bash
npx prisma migrate deploy
```

---

## Contributing

We welcome contributions! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow, branch naming conventions, commit message format, and pull request process.

**Quick links:**
- [Open a bug report](https://github.com/MuhammadOmerAbid/ecom-br/issues/new?template=bug_report.md)
- [Request a feature](https://github.com/MuhammadOmerAbid/ecom-br/issues/new?template=feature_request.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)

---

## License

Distributed under the MIT License. See [LICENSE](LICENSE) for details.

---

<div align="center">
  <sub>Built for Muhammad Omer Abid · Powered by Next.js + Prisma + Vercel</sub>
</div>
