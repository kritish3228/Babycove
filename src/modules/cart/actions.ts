"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { MarketCode } from "@/config/markets";
import { getDb } from "@/lib/db";
import { getCartPrincipal, type CartPrincipal } from "@/modules/cart/security";
import {
  getMarketContext,
  getSelectedMarketCode,
} from "@/modules/markets/market-context";
import {
  canSetCartQuantity,
  getAvailableQuantity,
  getEffectivePriceMinor,
  getVariantSelectionError,
} from "@/modules/shopping/logic";
import {
  addCartItemSchema,
  removeCartItemSchema,
  updateCartItemSchema,
} from "@/modules/shopping/validation";

class CartActionError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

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

async function getOrCreateCart(
  transaction: Prisma.TransactionClient,
  principal: CartPrincipal,
  marketCode: MarketCode,
) {
  const where = cartWhere(principal, marketCode);
  const owner =
    principal.kind === "user"
      ? { userId: principal.userId }
      : { guestTokenHash: principal.guestTokenHash };

  return transaction.cart.upsert({
    where,
    create: { ...owner, marketCode },
    update: {},
    select: { id: true },
  });
}

async function getPurchasableSelection(
  transaction: Prisma.TransactionClient,
  productId: string,
  variantId: string | null,
  market: Awaited<ReturnType<typeof getMarketContext>>,
) {
  const product = await transaction.product.findUnique({
    where: { id: productId },
    select: {
      status: true,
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
      variants: {
        select: { id: true, isActive: true },
      },
      inventories: {
        where: { marketCode: market.code, variantId: null },
        select: { quantity: true, reservedQuantity: true },
      },
    },
  });

  if (
    !product ||
    product.status !== "ACTIVE" ||
    !product.category.isActive ||
    (product.category.parent && !product.category.parent.isActive)
  ) {
    throw new CartActionError("product-unavailable");
  }

  const variantError = getVariantSelectionError({
    hasVariants: product.variants.length > 0,
    activeVariantIds: product.variants
      .filter((variant) => variant.isActive)
      .map((variant) => variant.id),
    selectedVariantId: variantId,
  });

  if (variantError) {
    throw new CartActionError(variantError);
  }

  const price = product.marketPrices[0];
  if (!price) {
    throw new CartActionError("price-unavailable");
  }

  getEffectivePriceMinor(price, market.currency);

  const inventory = variantId
    ? await transaction.inventory.findFirst({
        where: { productId, variantId, marketCode: market.code },
        select: { quantity: true, reservedQuantity: true },
      })
    : product.inventories[0];

  if (!inventory) {
    throw new CartActionError("out-of-stock");
  }

  return getAvailableQuantity(inventory.quantity, inventory.reservedQuantity);
}

function getCartErrorCode(error: unknown) {
  if (error instanceof CartActionError) {
    return error.code;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2034" || error.code === "P2002") {
      return "cart-conflict";
    }

    if (error.code === "P2003" || error.code === "P2025") {
      return "item-unavailable";
    }
  }

  return null;
}

function redirectForCartError(error: unknown): never {
  const code = getCartErrorCode(error);

  if (!code) {
    throw error;
  }

  redirect(`/cart?notice=${encodeURIComponent(code)}`);
}

export async function addCartItem(formData: FormData) {
  const requestedMarket = formData.get("marketCode");
  const requestedCurrency = formData.get("currency");
  if (
    (requestedMarket !== null && requestedMarket !== "" && requestedMarket !== "NP") ||
    (requestedCurrency !== null && requestedCurrency !== "" && requestedCurrency !== "NPR")
  ) {
    redirect("/cart?notice=invalid-item");
  }

  const parsed = addCartItemSchema.safeParse({
    productId: formData.get("productId"),
    variantId: formData.get("variantId"),
    quantity: formData.get("quantity"),
  });

  if (!parsed.success) {
    redirect("/cart?notice=invalid-item");
  }

  const market = await getMarketContext(await getSelectedMarketCode());
  const principal = await getCartPrincipal(true);

  if (!principal) {
    throw new Error("Unable to establish a cart owner.");
  }

  try {
    await getDb().$transaction(
      async (transaction) => {
        const availableQuantity = await getPurchasableSelection(
          transaction,
          parsed.data.productId,
          parsed.data.variantId,
          market,
        );
        const cart = await getOrCreateCart(
          transaction,
          principal,
          market.code,
        );
        const lineKey = parsed.data.variantId
          ? `v:${parsed.data.variantId}`
          : `p:${parsed.data.productId}`;
        const currentItem = await transaction.cartItem.findUnique({
          where: {
            cartId_lineKey: { cartId: cart.id, lineKey },
          },
          select: { quantity: true },
        });
        const nextQuantity =
          (currentItem?.quantity ?? 0) + parsed.data.quantity;

        if (!canSetCartQuantity(nextQuantity, availableQuantity)) {
          throw new CartActionError("insufficient-stock");
        }

        if (currentItem) {
          await transaction.cartItem.update({
            where: {
              cartId_lineKey: { cartId: cart.id, lineKey },
            },
            data: { quantity: nextQuantity },
          });
        } else {
          await transaction.cartItem.create({
            data: {
              cartId: cart.id,
              productId: parsed.data.productId,
              variantId: parsed.data.variantId,
              lineKey,
              quantity: nextQuantity,
            },
          });
        }
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    redirectForCartError(error);
  }

  revalidatePath("/cart");
  redirect("/cart?notice=added");
}

export async function updateCartItem(formData: FormData) {
  const parsed = updateCartItemSchema.safeParse({
    itemId: formData.get("itemId"),
    quantity: formData.get("quantity"),
  });

  if (!parsed.success) {
    redirect("/cart?notice=invalid-item");
  }

  const market = await getMarketContext(await getSelectedMarketCode());
  const principal = await getCartPrincipal();

  if (!principal) {
    redirect("/cart?notice=cart-not-found");
  }

  try {
    await getDb().$transaction(
      async (transaction) => {
        const cart = await transaction.cart.findUnique({
          where: cartWhere(principal, market.code),
          select: { id: true },
        });

        if (!cart) {
          throw new CartActionError("item-unavailable");
        }

        const item = await transaction.cartItem.findFirst({
          where: { id: parsed.data.itemId, cartId: cart.id },
          select: { productId: true, variantId: true },
        });

        if (!item) {
          throw new CartActionError("item-unavailable");
        }

        const availableQuantity = await getPurchasableSelection(
          transaction,
          item.productId,
          item.variantId,
          market,
        );

        if (!canSetCartQuantity(parsed.data.quantity, availableQuantity)) {
          throw new CartActionError("insufficient-stock");
        }

        const updated = await transaction.cartItem.updateMany({
          where: { id: parsed.data.itemId, cartId: cart.id },
          data: { quantity: parsed.data.quantity },
        });

        if (updated.count !== 1) {
          throw new CartActionError("item-unavailable");
        }
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    redirectForCartError(error);
  }

  revalidatePath("/cart");
  redirect("/cart?notice=updated");
}

export async function removeCartItem(formData: FormData) {
  const parsed = removeCartItemSchema.safeParse({
    itemId: formData.get("itemId"),
  });

  if (!parsed.success) {
    redirect("/cart?notice=invalid-item");
  }

  const market = await getMarketContext(await getSelectedMarketCode());
  const principal = await getCartPrincipal();

  if (!principal) {
    redirect("/cart?notice=cart-not-found");
  }

  const cart = await getDb().cart.findUnique({
    where: cartWhere(principal, market.code),
    select: { id: true },
  });

  if (cart) {
    await getDb().cartItem.deleteMany({
      where: { id: parsed.data.itemId, cartId: cart.id },
    });
  }

  revalidatePath("/cart");
  redirect("/cart?notice=removed");
}
