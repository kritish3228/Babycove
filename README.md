# BabyCove

BabyCove is a Nepal-only e-commerce platform for baby products, baby care,
cosmetics, skincare, beauty, and personal care. It supports customer
registration, email/password login, database-backed sessions, protected account
pages, admin product/category/inventory/order/shipping/review management,
shopping carts, wishlists, configurable Nepal shipping zones, immutable order
snapshots, inventory reservations, and Cash on Delivery checkout.

## Business configuration

- **Supported country:** Nepal (`NP`)
- **Currency:** Nepalese Rupee (`NPR` / `Rs.`)
- **Default locale:** `en-NP`
- **Timezone:** `Asia/Kathmandu`
- **Phone prefix:** `+977`
- **Active payment method:** Cash on Delivery (`CASH_ON_DELIVERY`)
- **Future payment provider interface:** eSewa and Khalti (interfaces only; no live credentials)
- **Delivery coverage:** Configured Nepal serviceable areas (province, district, municipality)

## Technology

- Next.js App Router with React and TypeScript strict mode
- Tailwind CSS
- PostgreSQL with Prisma ORM
- Better Auth for email/password authentication and persistent sessions
- Zod for input validation
- npm

## Project structure

```text
prisma/
  schema.prisma                 PostgreSQL models and relationships
prisma.config.ts                Prisma CLI and PostgreSQL connection settings
src/
  app/
    (auth)/                     Registration and login routes
    (store)/                    Storefront, catalogue, product, cart, and wishlist routes
    admin/                      Admin catalogue, order, review, and shipping routes
    api/auth/[...all]/          Better Auth route handler
    globals.css                 Global styles and design tokens
  components/
    auth/                       Login, registration, password, and logout UI
    layout/                     Store header and footer
    shared/                     Reusable storefront components
    storefront/                 Catalogue, product, cart, and error UI
  config/markets.ts             Nepal market, NPR currency, locale, and timezone config
  lib/                          Prisma, Better Auth, authorization, validation
  modules/cart/                 Cart data, guest identity, and actions
  modules/checkout/             Checkout validation, quotes, and order creation
  modules/categories/           Category data and management
  modules/markets/              Nepal market context resolution
  modules/orders/               Order snapshots, status transitions, and COD
  modules/payments/             Future eSewa/Khalti provider interface (no live APIs)
  modules/products/             Product data, validation, actions, and NPR pricing
  modules/reviews/              Verified-purchase reviews and moderation
  modules/shipping/             Nepal shipping zone matching and admin actions
  modules/shopping/             Catalog validation and cart business rules
  modules/wishlist/             Customer wishlist actions
prisma/seed.mjs                 Idempotent Nepal market and category seed
```

Prices are stored as integer minor units (`NPR`) with no currency conversion.
Order items and order headers keep product-name, price, currency, and delivery
snapshots so later catalog changes do not rewrite order history. Delivery areas
and fees are stored in PostgreSQL and remain unavailable until explicitly
configured by an administrator. Cash on Delivery is the only enabled payment
method.

## Requirements

- Node.js 20.9 or newer
- npm
- PostgreSQL for database-backed work

## Install and run

```bash
npm install
```

Copy `.env.example` to `.env` and replace its placeholders with values for your
environment. In PowerShell:

```powershell
Copy-Item .env.example .env
```

Set `DATABASE_URL` to a PostgreSQL connection string for a database you
control. Generate a Better Auth secret, for example:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Set `BETTER_AUTH_SECRET` to the generated value (at least 32 characters) and
`BETTER_AUTH_URL` to the application's absolute origin, such as
`http://localhost:3000` for local development. Use HTTPS in production. These
are server-only variables; do not rename them with the `NEXT_PUBLIC_` prefix.

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## PostgreSQL and Prisma

1. Install and start PostgreSQL, then create a database named `babycove` and a
   dedicated application role using your preferred secure process.
2. Put that database's connection string in `.env` as `DATABASE_URL`.
3. Generate the Prisma client with `npm run db:generate`.
4. Validate the schema with `npm run db:validate`.
5. After reviewing the checked-in migrations and confirming that
   `DATABASE_URL` targets the intended database, apply them with
   `npx prisma migrate deploy`.
6. Seed the Nepal (`NP` / `NPR`) market and starter product categories with
   `npm run db:seed`.

The database schema retains market columns and the legacy `INR` enum value in
PostgreSQL to preserve historical order snapshots and avoid destructive schema
migrations before any legacy data cleanup is explicitly approved. All
application flows, validations, and seeds operate exclusively in Nepal (`NP` /
`NPR`).

## Authentication

Better Auth uses its Prisma adapter and stores users, credential accounts,
sessions, and verification records in PostgreSQL. New users receive the
`CUSTOMER` role by default; server-side guards protect account and admin routes.

## Quality checks

```bash
npm run db:generate
npm run db:validate
npm test
npm run lint
npm run typecheck
npm run build
```

## Product management

The admin catalogue is available at `/admin/products`; create products at
`/admin/products/new`, review product details and inventory at
`/admin/products/[id]`, edit products at `/admin/products/[id]/edit`, and
manage category trees at `/admin/categories`. Products have a unique SKU and
slug, category, status, descriptions, brand, images, optional variants, and
NPR pricing. Inventory is tracked for Nepal with compare-and-set updates in
serializable transactions and retains audit adjustments.

## Shopping experience

The catalogue at `/shop` reads active products, categories, NPR prices,
images, and stock from PostgreSQL. Search, category and price filters,
availability filters, sorting, and pagination run on the server. Product
details are available at `/products/[slug]`.

Guest carts use an HTTP-only browser token whose hash is stored in PostgreSQL.
Authenticated carts are owned by the signed-in user. Wishlists require
authentication and are persistent per user.

Shipping starts unavailable until an administrator configures a Nepal location
and NPR fee at `/admin/shipping`. No delivery prices or coverage are assumed.
Checkout validates Nepal addresses (province, district, municipality, ward
number, and `+977` mobile number) and creates unpaid Cash on Delivery orders;
administrators record cash collection only after delivery. Live eSewa and
Khalti integrations remain future work.
