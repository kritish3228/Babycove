import "server-only";

import { ProductStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { io } from "next/cache";

import { DEFAULT_MARKET_CODE, markets, type MarketCode } from "@/config/markets";
import { getDb } from "@/lib/db";
import { getMarketPriceForDisplay } from "@/modules/products/pricing";

export type ProductSort = "name" | "createdAt" | "price-np";

export type ProductFilters = {
  query?: string;
  categoryId?: string;
  status?: ProductStatus;
  sort: ProductSort;
  direction: "asc" | "desc";
};

const productListInclude = {
  category: { select: { id: true, name: true, slug: true } },
  marketPrices: {
    where: { marketCode: DEFAULT_MARKET_CODE },
  },
  inventories: {
    where: { variantId: null, marketCode: DEFAULT_MARKET_CODE },
    include: { market: { select: { currency: true } } },
  },
} satisfies Prisma.ProductInclude;

const productDetailInclude = {
  category: { include: { parent: { select: { name: true } } } },
  marketPrices: {
    where: { marketCode: DEFAULT_MARKET_CODE },
  },
  images: { orderBy: { sortOrder: "asc" } },
  variants: {
    orderBy: { sku: "asc" },
    include: {
      inventories: {
        where: { marketCode: DEFAULT_MARKET_CODE },
        include: {
          market: { select: { currency: true } },
          adjustments: {
            orderBy: { createdAt: "desc" },
            take: 5,
            include: {
              admin: { select: { name: true, email: true } },
            },
          },
        },
      },
    },
  },
  inventories: {
    where: { variantId: null, marketCode: DEFAULT_MARKET_CODE },
    include: {
      market: { select: { currency: true } },
      adjustments: {
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { admin: { select: { name: true, email: true } } },
      },
    },
  },
} satisfies Prisma.ProductInclude;

export type ProductWithDetails = Prisma.ProductGetPayload<{
  include: typeof productDetailInclude;
}>;

export async function getProducts(filters: ProductFilters) {
  await io();

  const where: Prisma.ProductWhereInput = {
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.query
      ? {
          OR: [
            { name: { contains: filters.query, mode: "insensitive" } },
            { sku: { contains: filters.query, mode: "insensitive" } },
            { slug: { contains: filters.query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const products = await getDb().product.findMany({
    where,
    include: productListInclude,
    orderBy:
      filters.sort === "name" || filters.sort === "createdAt"
        ? { [filters.sort]: filters.direction }
        : { createdAt: "desc" },
  });

  if (filters.sort === "price-np") {
    const marketCode: MarketCode = DEFAULT_MARKET_CODE;
    const multiplier = filters.direction === "asc" ? 1 : -1;

    products.sort((left, right) => {
      const leftPrice = getMarketPriceForDisplay(
        left.marketPrices.find((price) => price.marketCode === marketCode) ?? null,
        marketCode,
      );
      const rightPrice = getMarketPriceForDisplay(
        right.marketPrices.find((price) => price.marketCode === marketCode) ?? null,
        marketCode,
      );
      const leftAmount =
        leftPrice?.saleAmountMinor ?? leftPrice?.regularAmountMinor ?? null;
      const rightAmount =
        rightPrice?.saleAmountMinor ?? rightPrice?.regularAmountMinor ?? null;

      if (leftAmount === null || rightAmount === null) {
        if (leftAmount === rightAmount) {
          return 0;
        }

        return leftAmount === null ? 1 : -1;
      }

      return (leftAmount - rightAmount) * multiplier;
    });
  }

  return products;
}

export async function getProduct(productId: string) {
  await io();

  return getDb().product.findUnique({
    where: { id: productId },
    include: productDetailInclude,
  });
}

export async function getProductPriceForMarket(
  productId: string,
  marketCode: MarketCode,
) {
  await io();

  const price = await getDb().marketPrice.findUnique({
    where: { productId_marketCode: { productId, marketCode } },
    include: { market: { select: { currency: true } } },
  });

  if (price && price.market.currency !== markets[marketCode].currency) {
    throw new Error(
      `Market currency does not match the ${markets[marketCode].name} configuration.`,
    );
  }

  return getMarketPriceForDisplay(
    price
      ? {
          amountMinor: price.amountMinor,
          saleAmountMinor: price.saleAmountMinor,
          currency: price.currency,
        }
      : null,
    marketCode,
  );
}

export function isProductStatus(value: string): value is ProductStatus {
  return new Set<string>(Object.values(ProductStatus)).has(value);
}
