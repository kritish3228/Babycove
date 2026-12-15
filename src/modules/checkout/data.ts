import "server-only";

import type { Prisma } from "@prisma/client";
import { io } from "next/cache";

import type { MarketContext } from "@/modules/markets/market-context";
import { getDb } from "@/lib/db";
import {
  canSetCartQuantity,
  getEffectivePriceMinor,
  getAvailableQuantity,
} from "@/modules/shopping/logic";
import {
  calculateCheckoutTotals,
  CheckoutCalculationError,
} from "@/modules/checkout/logic";

export class CheckoutDataError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

type CheckoutDatabase = Pick<Prisma.TransactionClient, "cart" | "inventory">;

export async function loadCheckoutCartQuote(
  database: CheckoutDatabase,
  userId: string,
  market: MarketContext,
) {
  const cart = await database.cart.findUnique({
    where: {
      userId_marketCode: { userId, marketCode: market.code },
    },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          product: {
            include: {
              category: {
                select: {
                  isActive: true,
                  parent: { select: { isActive: true } },
                },
              },
              marketPrices: {
                where: { marketCode: market.code },
                select: {
                  amountMinor: true,
                  saleAmountMinor: true,
                  currency: true,
                },
              },
              _count: { select: { variants: true } },
            },
          },
          variant: {
            select: {
              id: true,
              productId: true,
              sku: true,
              name: true,
              attributes: true,
              isActive: true,
            },
          },
        },
      },
    },
  });

  if (!cart || cart.items.length === 0) {
    throw new CheckoutDataError("empty-cart");
  }

  const lines = [];

  for (const item of cart.items) {
    const product = item.product;

    if (
      product.status !== "ACTIVE" ||
      !product.category.isActive ||
      (product.category.parent && !product.category.parent.isActive)
    ) {
      throw new CheckoutDataError("product-unavailable");
    }

    const hasVariants = product._count.variants > 0;
    if (
      (hasVariants &&
        (!item.variant ||
          !item.variant.isActive ||
          item.variant.productId !== product.id)) ||
      (!hasVariants && item.variant !== null)
    ) {
      throw new CheckoutDataError("variant-unavailable");
    }

    const price = product.marketPrices[0];
    if (!price) {
      throw new CheckoutDataError("price-unavailable");
    }

    const unitPriceMinor = getEffectivePriceMinor(price, market.currency);
    if (!canSetCartQuantity(item.quantity, 999)) {
      throw new CheckoutDataError("invalid-quantity");
    }

    const inventory = await database.inventory.findFirst({
      where: {
        productId: product.id,
        variantId: item.variant?.id ?? null,
        marketCode: market.code,
      },
      select: {
        id: true,
        quantity: true,
        reservedQuantity: true,
      },
    });

    if (!inventory) {
      throw new CheckoutDataError("insufficient-stock");
    }

    const availableQuantity = getAvailableQuantity(
      inventory.quantity,
      inventory.reservedQuantity,
    );

    if (availableQuantity < item.quantity) {
      throw new CheckoutDataError("insufficient-stock");
    }

    const attributes = item.variant ? item.variant.attributes : null;

    lines.push({
      cartItemId: item.id,
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      variantId: item.variant?.id ?? null,
      variantName: item.variant?.name ?? null,
      variantSku: item.variant?.sku ?? null,
      variantAttributes: attributes,
      quantity: item.quantity,
      inventoryId: inventory.id,
      inventoryQuantity: inventory.quantity,
      reservedQuantity: inventory.reservedQuantity,
      regularUnitPriceMinor: price.amountMinor,
      unitPriceMinor,
      discountAmountMinor:
        (price.amountMinor - unitPriceMinor) * item.quantity,
      lineTotalMinor: unitPriceMinor * item.quantity,
    });
  }

  let totals: ReturnType<typeof calculateCheckoutTotals>;
  try {
    totals = calculateCheckoutTotals(
      lines.map((line) => ({
        regularUnitPriceMinor: line.regularUnitPriceMinor,
        unitPriceMinor: line.unitPriceMinor,
        quantity: line.quantity,
      })),
      0,
    );
  } catch (error) {
    if (error instanceof CheckoutCalculationError) {
      throw new CheckoutDataError("checkout-total-invalid");
    }

    throw error;
  }

  return { cartId: cart.id, lines, totals };
}

export async function getCheckoutCartQuote(
  userId: string,
  market: MarketContext,
) {
  await io();
  return loadCheckoutCartQuote(getDb(), userId, market);
}
