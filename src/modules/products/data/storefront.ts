import "server-only";

import { Prisma } from "@prisma/client";
import { io } from "next/cache";

import type { MarketCode } from "@/config/markets";
import { markets } from "@/config/markets";
import { getDb } from "@/lib/db";
import { getMarketPriceForDisplay } from "@/modules/products/pricing";
import type { CatalogSearch } from "@/modules/shopping/validation";

const pageSize = 12;

function storefrontProductInclude(marketCode: MarketCode) {
  return {
    category: {
      select: { id: true, name: true, slug: true },
    },
    marketPrices: {
      where: { marketCode },
      select: {
        amountMinor: true,
        saleAmountMinor: true,
        currency: true,
        marketCode: true,
      },
    },
    images: {
      orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      take: 1,
      select: { url: true, altText: true },
    },
  } satisfies Prisma.ProductInclude;
}

export type StorefrontProduct = Prisma.ProductGetPayload<{
  include: ReturnType<typeof storefrontProductInclude>;
}> & { hasStock: boolean };

export async function getStorefrontCategories() {
  await io();

  return getDb().category.findMany({
    where: { isActive: true, parentId: null },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      children: {
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, slug: true },
      },
    },
  });
}

export async function getStorefrontProducts(
  filters: CatalogSearch,
  marketCode: MarketCode,
) {
  await io();

  const db = getDb();
  let categoryIds: string[] | null = null;

  if (filters.category) {
    const category = await db.category.findUnique({
      where: { slug: filters.category },
      select: {
        id: true,
        isActive: true,
        parent: { select: { isActive: true } },
        children: {
          where: { isActive: true },
          select: { id: true },
        },
      },
    });

    if (
      !category?.isActive ||
      (category.parent && !category.parent.isActive)
    ) {
      categoryIds = [];
    } else {
      categoryIds = [category.id, ...category.children.map(({ id }) => id)];
    }
  }

  const market = { code: marketCode, currency: markets[marketCode].currency };
  const where: Prisma.Sql[] = [
    Prisma.sql`p."status" = 'ACTIVE'`,
    Prisma.sql`c."isActive" = TRUE`,
    Prisma.sql`(
      c."parentId" IS NULL
      OR EXISTS (
        SELECT 1 FROM "Category" parent
        WHERE parent."id" = c."parentId" AND parent."isActive" = TRUE
      )
    )`,
    Prisma.sql`mp."amountMinor" > 0 AND (
      mp."saleAmountMinor" IS NULL
      OR (
        mp."saleAmountMinor" > 0
        AND mp."saleAmountMinor" < mp."amountMinor"
      )
    )`,
  ];

  if (categoryIds) {
    where.push(
      categoryIds.length > 0
        ? Prisma.sql`p."categoryId" IN (${Prisma.join(categoryIds)})`
        : Prisma.sql`FALSE`,
    );
  }

  if (filters.q) {
    const search = `%${filters.q}%`;
    where.push(Prisma.sql`(
      p."name" ILIKE ${search}
      OR p."sku" ILIKE ${search}
      OR COALESCE(p."brand", '') ILIKE ${search}
      OR COALESCE(p."shortDescription", '') ILIKE ${search}
      OR COALESCE(p."description", '') ILIKE ${search}
      OR EXISTS (
        SELECT 1 FROM "ProductVariant" v
        WHERE v."productId" = p."id"
          AND v."isActive" = TRUE
          AND (v."name" ILIKE ${search} OR v."sku" ILIKE ${search})
      )
    )`);
  }

  const effectivePrice = Prisma.sql`COALESCE(
    mp."saleAmountMinor",
    mp."amountMinor"
  )`;

  if (filters.minPrice !== undefined) {
    where.push(Prisma.sql`${effectivePrice} >= ${filters.minPrice}`);
  }

  if (filters.maxPrice !== undefined) {
    where.push(Prisma.sql`${effectivePrice} <= ${filters.maxPrice}`);
  }

  const hasAvailableStock = Prisma.sql`(
    EXISTS (
      SELECT 1
      FROM "ProductVariant" v
      JOIN "Inventory" i
        ON i."variantId" = v."id" AND i."productId" = v."productId"
      WHERE v."productId" = p."id"
        AND v."isActive" = TRUE
        AND i."marketCode" = ${market.code}::char(2)
        AND i."quantity" > i."reservedQuantity"
    )
    OR (
      NOT EXISTS (
        SELECT 1 FROM "ProductVariant" v
        WHERE v."productId" = p."id"
      )
      AND EXISTS (
        SELECT 1 FROM "Inventory" i
        WHERE i."productId" = p."id"
          AND i."variantId" IS NULL
          AND i."marketCode" = ${market.code}::char(2)
          AND i."quantity" > i."reservedQuantity"
      )
    )
  )`;

  if (filters.availability === "in-stock") {
    where.push(hasAvailableStock);
  } else if (filters.availability === "out-of-stock") {
    where.push(Prisma.sql`NOT ${hasAvailableStock}`);
  }

  const from = Prisma.sql`
    FROM "Product" p
    JOIN "Category" c ON c."id" = p."categoryId"
    JOIN "MarketPrice" mp
      ON mp."productId" = p."id"
      AND mp."marketCode" = ${market.code}::char(2)
      AND mp."currency" = ${market.currency}::"Currency"
  `;
  const whereSql = Prisma.join(where, " AND ");
  const orderBy =
    filters.sort === "name"
      ? Prisma.sql`lower(p."name") ASC, p."id" ASC`
      : filters.sort === "price-asc"
        ? Prisma.sql`${effectivePrice} ASC, p."id" ASC`
        : filters.sort === "price-desc"
          ? Prisma.sql`${effectivePrice} DESC, p."id" ASC`
          : Prisma.sql`p."createdAt" DESC, p."id" ASC`;
  const offset = (filters.page - 1) * pageSize;

  const [countRows, orderedIds] = await Promise.all([
    db.$queryRaw<{ count: bigint }[]>(
      Prisma.sql`SELECT COUNT(*) AS count ${from} WHERE ${whereSql}`,
    ),
    db.$queryRaw<{ id: string; hasStock: boolean }[]>(
      Prisma.sql`
        SELECT p."id", ${hasAvailableStock} AS "hasStock"
        ${from}
        WHERE ${whereSql}
        ORDER BY ${orderBy}
        LIMIT ${pageSize}
        OFFSET ${offset}
      `,
    ),
  ]);
  const total = Number(countRows[0]?.count ?? BigInt(0));
  const ids = orderedIds.map(({ id }) => id);

  if (ids.length === 0) {
    return { products: [] as StorefrontProduct[], total, page: filters.page, pageSize };
  }

  const products = await db.product.findMany({
    where: { id: { in: ids } },
    include: storefrontProductInclude(marketCode),
  });
  const productById = new Map(products.map((product) => [product.id, product]));
  const stockById = new Map(orderedIds.map(({ id, hasStock }) => [id, hasStock]));

  return {
    products: ids.flatMap((id) => {
      const product = productById.get(id);
      return product ? [{ ...product, hasStock: stockById.get(id) ?? false }] : [];
    }),
    total,
    page: filters.page,
    pageSize,
  };
}

function storefrontProductDetailInclude(marketCode: MarketCode) {
  return {
    category: {
      select: {
        id: true,
        name: true,
        slug: true,
        isActive: true,
        parent: { select: { isActive: true } },
      },
    },
    images: {
      orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      select: { id: true, url: true, altText: true, isPrimary: true },
    },
    marketPrices: {
      where: { marketCode },
      select: {
        amountMinor: true,
        saleAmountMinor: true,
        currency: true,
        marketCode: true,
      },
    },
    variants: {
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        sku: true,
        isActive: true,
        attributes: true,
        inventories: {
          where: { marketCode },
          select: {
            marketCode: true,
            quantity: true,
            reservedQuantity: true,
          },
        },
      },
    },
    inventories: {
      where: { marketCode, variantId: null },
      select: {
        marketCode: true,
        quantity: true,
        reservedQuantity: true,
      },
    },
    _count: { select: { variants: true } },
  } satisfies Prisma.ProductInclude;
}

export type StorefrontProductDetail = Prisma.ProductGetPayload<{
  include: ReturnType<typeof storefrontProductDetailInclude>;
}>;

export async function getStorefrontProductBySlug(
  slug: string,
  marketCode: MarketCode,
) {
  await io();

  const product = await getDb().product.findUnique({
    where: { slug, status: "ACTIVE" },
    include: storefrontProductDetailInclude(marketCode),
  });

  if (
    !product?.category.isActive ||
    (product.category.parent && !product.category.parent.isActive)
  ) {
    return null;
  }

  return product;
}

export function getStorefrontPrice(
  prices: StorefrontProduct["marketPrices"] | StorefrontProductDetail["marketPrices"],
  marketCode: MarketCode,
) {
  const price = prices.find((entry) => entry.marketCode === marketCode);

  if (!price) {
    return null;
  }

  return getMarketPriceForDisplay(
    {
      amountMinor: price.amountMinor,
      saleAmountMinor: price.saleAmountMinor,
      currency: price.currency,
    },
    marketCode,
  );
}
