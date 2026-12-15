# BabyCove

BabyCove is a multi-market e-commerce foundation for baby products, baby care,
cosmetics, skincare, beauty, and personal care. Phase 2 adds customer
registration, email/password login, database-backed sessions, and a protected
account page. Phase 3 adds admin product, category, pricing, image, variant, and
inventory management. Phase 4 adds the customer catalogue, market-specific
shopping carts, and authenticated wishlists. Phase 5 adds authenticated
checkout, address management, configurable shipping zones, immutable order
snapshots, inventory reservations, and Cash on Delivery order management.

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
    admin/                      Admin catalogue, order, and shipping routes
    api/auth/[...all]/          Better Auth route handler
    globals.css                 Global styles and design tokens
  components/
    auth/                       Login, registration, password, and logout UI
    layout/                     Store header and footer
    shared/                     Reusable storefront components
    storefront/                 Catalogue, product, cart, and error UI
  config/markets.ts             Market, currency, locale, and config status
  lib/                          Prisma, Better Auth, authorization, validation
  modules/cart/                 Cart data, guest identity, and actions
  modules/checkout/             Checkout validation, quotes, and order creation
  modules/categories/           Category data and management
  modules/markets/              Market selection and request context
  modules/orders/               Order snapshots, status transitions, and COD
  modules/payments/             Future online-provider interface (no live APIs)
  modules/products/             Product data, validation, actions, and pricing
  modules/shopping/             Catalog validation and cart business rules
  modules/wishlist/             Customer wishlist actions
prisma/seed.mjs                 Idempotent market and category seed
```

The Prisma schema stores market prices as integer minor units with an explicit
currency. It does not convert prices between NPR and INR. Order items keep
product-name and price snapshots so later catalog changes do not rewrite order
history. Market currencies and country context are defined in
`src/config/markets.ts`; delivery areas and fees are stored per market in
PostgreSQL and remain unavailable until explicitly configured. Cash on Delivery
is the only enabled payment method.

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
Keep production secrets in your hosting provider's secret configuration.

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## PostgreSQL, Prisma, and markets

1. Install and start PostgreSQL, then create a database named `babycove` and a
   dedicated application role using your preferred secure process.
2. Put that database's connection string in `.env` as `DATABASE_URL`.
3. Generate the Prisma client with `npm run db:generate`.
4. Validate the schema with `npm run db:validate`.
5. After reviewing the checked-in migrations and confirming that
   `DATABASE_URL` targets the intended database, apply them with
   `npx prisma migrate deploy`.
6. Seed the Nepal and India markets and starter product categories with
   `npm run db:seed`.

The Phase 4 migration at
`prisma/migrations/20261215032329_phase4_shopping/migration.sql` was generated
with Prisma's create-only workflow and has been applied to the local
development database. The Phase 5 migration at
`prisma/migrations/20261215041000_phase5_checkout_orders/migration.sql` is
additive and has not been applied. Review the migration and confirm the target
database before applying it with `npx prisma migrate deploy`; do not reset the
database.
`src/lib/db.ts` lazily creates and globally reuses one Prisma Client with
Prisma's PostgreSQL driver adapter. It reads `DATABASE_URL` from the server
environment and does not connect until a query runs. The Prisma CLI reads the
same setting through `prisma.config.ts`. The seed uses upserts and does not add
sample users, products, orders, or payments.

## Authentication

Better Auth uses its Prisma adapter and stores users, credential accounts,
sessions, and verification records in PostgreSQL. Registration and login use
Better Auth's password handling and persistent database sessions. Registration
requires a 12-character password; email verification is not enabled because no
email delivery provider is configured.

New users receive the `CUSTOMER` role by default. The role field is excluded
from user input, registration requests that try to set it are rejected, and a
database hook always assigns `CUSTOMER`. The server-side
`src/lib/auth-guard.ts` verifies sessions and checks roles against the database;
`requireAdmin()` protects admin routes and every admin mutation verifies the
user's database role on the server. No role-promotion endpoint is included.
Assigning an administrator is a controlled operational task, not a public
registration option.

The account page verifies the session on the server and redirects unauthenticated
visitors to `/login`. Login redirects to the fixed internal `/account` path;
user-supplied redirect URLs are not accepted.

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
manage category trees at `/admin/categories`. The existing idempotent seed
adds the starter categories; categories shown on the storefront are read from
PostgreSQL rather than duplicated in UI code.

Products have a unique SKU and slug, category, status, descriptions, brand,
images, optional variants, and independent Nepal/India prices. Regular and
sale prices are stored as integer minor units with the currency taken from the
market configuration. No exchange-rate conversion is performed. Product and
variant inventory is tracked separately per market; stock changes use
compare-and-set updates in serializable transactions and retain the admin,
reason, previous quantity, new quantity, and timestamp.

Product images are currently managed by URL. The storage adapter interface is
the integration point for a future storage provider; no storage vendor or
credentials are configured.

## Shopping experience

Market definitions currently cover Nepal (NP / NPR / `en-NP` / `+977`) and India
(IN / INR / `en-IN` / `+91`). The catalogue at `/shop` reads active products,
categories, prices, images, and stock from PostgreSQL. Search, category and
price filters, availability filters, sorting, and pagination run on the server.
Product details are available at `/products/[slug]`.

The market selector keeps Nepal and India carts separate; no exchange-rate
conversion is performed. Cart prices are always re-read from the selected
market's price record, and cart actions validate product status, variants, and
available stock without reserving or decrementing inventory. Guest carts use an
HTTP-only browser token whose hash is stored in PostgreSQL. Authenticated carts
are owned by the signed-in user. Wishlists require authentication and are
persistent per user. Guest cart contents are not automatically merged into an
account cart after sign-in.

The Phase 4 migration adds cart, cart-item, and wishlist-item tables with their
indexes, foreign keys, and checks. The pending Phase 5 migration adds shipping
zones, order status history, order and item snapshot fields, COD payment
collection fields, and order-linked inventory adjustment fields. It does not
drop tables or columns, and the application has not applied it. Shipping starts
unavailable until an administrator configures a location and fee for the
relevant market. No delivery prices or coverage are assumed. Checkout creates
unpaid COD orders; administrators record collection only after delivery. Live
eSewa and Khalti integrations, reviews, and ratings remain out of scope.
