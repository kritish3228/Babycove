import "server-only";

import { Prisma } from "@prisma/client";
import { io } from "next/cache";

import type { MarketCode } from "@/config/markets";
import { getCurrentSession } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import {
  calculateLineSubtotal,
  getAvailableQuantity,
  getEffectivePriceMinor,
} from "@/modules/shopping/logic";
import {
  getCartPrincipal,
  type CartPrincipal,
} from "@/modules/cart/security";
import type { MarketContext } from "@/modules/markets/market-context";

function cartWhere(principal: CartPrincipal, marketCode: MarketCode) {
  return principal.kind === "user"
    ? {
        userId_marketCode: {
          userId: principal.userId,
          marketCode,
        },
      }
    : {
        guestTokenHash_marketCode: {
          guestTokenHash: principal.guestTokenHash,
          marketCode,
        },
      };
}

function cartSnapshotInclude(marketCode: MarketCode) {
  return {
    items: {
      orderBy: { createdAt: "asc" },
      include: {
        product: {
          include: {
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
              take: 1,
              select: { url: true, altText: true },
            },
            marketPrices: {
              where: { marketCode },
              select: {
                amountMinor: true,
                saleAmountMinor: true,
                currency: true,
              },
            },
            inventories: {
              where: { marketCode, variantId: null },
              select: { quantity: true, reservedQuantity: true },
            },
            _count: { select: { variants: true } },
          },
        },
        variant: {
          include: {
            inventories: {
              where: { marketCode },
              select: { quantity: true, reservedQuantity: true },
            },
          },
        },
      },
    },
  } satisfies Prisma.CartInclude;
}

export type CartSnapshotRecord = Prisma.CartGetPayload<{
  include: ReturnType<typeof cartSnapshotInclude>;
}>;

export async function getCartSnapshot(market: MarketContext) {
  await io();

  const principal = await getCartPrincipal();

  if (!principal) {
    return { market, lines: [], itemCount: 0, subtotalMinor: 0 };
  }

  const cart = await getDb().cart.findUnique({
    where: cartWhere(principal, market.code),
    include: cartSnapshotInclude(market.code),
  });

  if (!cart) {
    return { market, lines: [], itemCount: 0, subtotalMinor: 0 };
  }

  const lines = cart.items.map((item) => {
    const product = item.product;
    const price = product.marketPrices[0];
    const unitPriceMinor = price
      ? getEffectivePriceMinor(price, market.currency)
      : null;
    const inventory = item.variant
      ? item.variant.inventories[0]
      : product.inventories[0];
    const availableQuantity = inventory
      ? getAvailableQuantity(inventory.quantity, inventory.reservedQuantity)
      : 0;
    const variantIsValid = product._count.variants === 0
      ? item.variant === null
      : item.variant?.isActive === true;
    const productIsActive =
      product.status === "ACTIVE" &&
      product.category.isActive &&
      (!product.category.parent || product.category.parent.isActive);
    const canPurchase =
      productIsActive &&
      variantIsValid &&
      unitPriceMinor !== null &&
      availableQuantity >= item.quantity;
    const issue = !productIsActive
      ? "This product is no longer available."
      : !variantIsValid
        ? "This product option is no longer available."
        : unitPriceMinor === null
          ? "Pricing is not currently available in NPR."
          : availableQuantity === 0
            ? "This item is out of stock."
            : availableQuantity < item.quantity
              ? `Only ${availableQuantity} available; update the quantity to continue.`
              : null;

    return {
      id: item.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? null,
      sku: item.variant?.sku ?? product.sku,
      variantName: item.variant?.name ?? null,
      quantity: item.quantity,
      availableQuantity,
      unitPriceMinor,
      lineSubtotalMinor:
        canPurchase && unitPriceMinor !== null
          ? calculateLineSubtotal(unitPriceMinor, item.quantity)
          : 0,
      canPurchase,
      issue,
    };
  });

  return {
    market,
    lines,
    itemCount: lines.reduce((total, line) => total + line.quantity, 0),
    subtotalMinor: lines.reduce(
      (total, line) => total + line.lineSubtotalMinor,
      0,
    ),
  };
}

export async function getWishlistSnapshot(marketCode: MarketCode) {
  await io();

  const session = await getCurrentSession();

  if (!session) {
    return null;
  }

  const items = await getDb().wishlistItem.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: {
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
            take: 1,
            select: { url: true, altText: true },
          },
          marketPrices: {
            where: { marketCode },
            select: {
              marketCode: true,
              amountMinor: true,
              saleAmountMinor: true,
              currency: true,
            },
          },
        },
      },
    },
  });

  return items;
}
