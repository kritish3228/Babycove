"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { markets, type MarketCode } from "@/config/markets";
import { requireUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import {
  countryCodeSchema,
  currencySchema,
  marketCodeSchema,
} from "@/lib/validations/market";
import { parseAddressInput } from "@/modules/addresses/validation";
import { loadCheckoutCartQuote, CheckoutDataError } from "@/modules/checkout/data";
import {
  calculateCheckoutTotals,
  CheckoutCalculationError,
  getReservedQuantityAfterChange,
} from "@/modules/checkout/logic";
import { getRequestMarketContext } from "@/modules/markets/market-context";
import { getShippingQuote } from "@/modules/shipping/data";
import { checkoutSubmissionSchema } from "@/modules/checkout/validation";

class CheckoutActionError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

function getCheckoutErrorCode(error: unknown) {
  if (
    error instanceof CheckoutActionError ||
    error instanceof CheckoutDataError
  ) {
    return error.code;
  }

  if (error instanceof CheckoutCalculationError) {
    return "checkout-total-invalid";
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2034") {
      return "checkout-conflict";
    }

    if (error.code === "P2003" || error.code === "P2025") {
      return "checkout-data-changed";
    }
  }

  return null;
}

function toInputJson(value: Prisma.JsonValue): Prisma.InputJsonValue {
  if (value === null) {
    throw new CheckoutActionError("variant-data-invalid");
  }

  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

async function reserveOrderInventory(
  transaction: Prisma.TransactionClient,
  orderId: string,
  userId: string,
  marketCode: MarketCode,
  lines: Awaited<ReturnType<typeof loadCheckoutCartQuote>>["lines"],
) {
  const groupedLines = new Map<
    string,
    { productId: string; variantId: string | null; quantity: number }
  >();

  for (const line of lines) {
    const current = groupedLines.get(line.inventoryId);
    groupedLines.set(line.inventoryId, {
      productId: line.productId,
      variantId: line.variantId,
      quantity: (current?.quantity ?? 0) + line.quantity,
    });
  }

  for (const [inventoryId, line] of groupedLines) {
    const inventory = await transaction.inventory.findFirst({
      where: {
        id: inventoryId,
        productId: line.productId,
        variantId: line.variantId,
        marketCode,
      },
    });

    if (!inventory) {
      throw new CheckoutActionError("insufficient-stock");
    }

    const nextReservedQuantity = getReservedQuantityAfterChange(
      inventory.quantity,
      inventory.reservedQuantity,
      line.quantity,
      "reserve",
    );

    if (nextReservedQuantity === null) {
      throw new CheckoutActionError("insufficient-stock");
    }

    const updated = await transaction.inventory.updateMany({
      where: {
        id: inventory.id,
        quantity: inventory.quantity,
        reservedQuantity: inventory.reservedQuantity,
      },
      data: { reservedQuantity: { increment: line.quantity } },
    });

    if (updated.count !== 1) {
      throw new CheckoutActionError("checkout-conflict");
    }

    await transaction.inventoryAdjustment.create({
      data: {
        inventoryId: inventory.id,
        adminId: null,
        actorUserId: userId,
        orderId,
        type: "RESERVATION",
        previousQuantity: inventory.quantity,
        newQuantity: inventory.quantity,
        previousReservedQuantity: inventory.reservedQuantity,
        newReservedQuantity: nextReservedQuantity,
        reason: "Reserved for customer order.",
      },
    });
  }
}

export async function placeOrder(formData: FormData) {
  const user = await requireUser();
  const requestedMarket = formData.get("marketCode");
  if (requestedMarket !== null && requestedMarket !== "" && !marketCodeSchema.safeParse(requestedMarket).success) {
    redirect("/checkout?notice=invalid-market");
  }
  const requestedCurrency = formData.get("currency");
  if (requestedCurrency !== null && requestedCurrency !== "" && !currencySchema.safeParse(requestedCurrency).success) {
    redirect("/checkout?notice=invalid-currency");
  }
  const requestedCountry = formData.get("countryCode");
  if (requestedCountry !== null && requestedCountry !== "" && !countryCodeSchema.safeParse(requestedCountry).success) {
    redirect("/checkout?notice=invalid-country");
  }

  const parsed = checkoutSubmissionSchema.safeParse({
    addressId: formData.get("addressId"),
    idempotencyKey: formData.get("idempotencyKey"),
  });

  if (!parsed.success) {
    redirect("/checkout?notice=invalid-checkout");
  }

  const market = await getRequestMarketContext();
  const db = getDb();
  let orderId: string | null = null;
  let failure: string | null = null;

  try {
    orderId = await db.$transaction(
      async (transaction) => {
        const existingOrder = await transaction.order.findUnique({
          where: {
            userId_idempotencyKey: {
              userId: user.id,
              idempotencyKey: parsed.data.idempotencyKey,
            },
          },
          select: { id: true },
        });

        if (existingOrder) {
          return existingOrder.id;
        }

        const savedAddress = await transaction.address.findFirst({
          where: {
            id: parsed.data.addressId,
            userId: user.id,
            countryCode: markets[market.code].countryCode,
          },
        });

        if (!savedAddress) {
          throw new CheckoutActionError("address-not-found");
        }

        const deliveryAddress = parseAddressInput(
          {
            fullName: savedAddress.fullName,
            phone: savedAddress.phone ?? "",
            region: savedAddress.region ?? "",
            district: savedAddress.district ?? "",
            municipality: savedAddress.municipality ?? "",
            wardNumber: savedAddress.wardNumber ?? "",
            line1: savedAddress.line1,
            line2: savedAddress.line2 ?? "",
            city: savedAddress.city,
            postalCode: savedAddress.postalCode ?? "",
            deliveryInstructions: savedAddress.deliveryInstructions ?? "",
          },
          market.code,
        );

        if (!deliveryAddress.success) {
          throw new CheckoutActionError("address-invalid");
        }

        const shipping = await getShippingQuote(
          transaction,
          market.code,
          deliveryAddress.data,
        );

        if (!shipping.available) {
          throw new CheckoutActionError(
            shipping.reason === "not-configured"
              ? "delivery-not-configured"
              : "delivery-unavailable",
          );
        }

        const cart = await loadCheckoutCartQuote(
          transaction,
          user.id,
          market,
        );
        const totals = calculateCheckoutTotals(
          cart.lines.map((line) => ({
            regularUnitPriceMinor: line.regularUnitPriceMinor,
            unitPriceMinor: line.unitPriceMinor,
            quantity: line.quantity,
          })),
          shipping.feeAmountMinor,
        );

        const order = await transaction.order.create({
          data: {
            userId: user.id,
            marketCode: market.code,
            currency: market.currency,
            status: "PENDING",
            paymentMethod: "CASH_ON_DELIVERY",
            idempotencyKey: parsed.data.idempotencyKey,
            ...totals,
            shippingZoneCode: shipping.zone.slug,
            shippingZoneName: shipping.zone.name,
            deliveryRecipientName: deliveryAddress.data.fullName,
            deliveryPhone: deliveryAddress.data.phone,
            deliveryCountryCode: markets[market.code].countryCode,
            deliveryRegion: deliveryAddress.data.region,
            deliveryDistrict: deliveryAddress.data.district,
            deliveryMunicipality: deliveryAddress.data.municipality,
            deliveryWardNumber: deliveryAddress.data.wardNumber,
            deliveryStreetAddress: deliveryAddress.data.line1,
            deliveryLocality: deliveryAddress.data.line2,
            deliveryCity: deliveryAddress.data.city,
            deliveryPostalCode: deliveryAddress.data.postalCode,
            deliveryInstructions:
              deliveryAddress.data.deliveryInstructions,
          },
          select: { id: true },
        });

        await transaction.orderItem.createMany({
          data: cart.lines.map((line) => ({
            orderId: order.id,
            productId: line.productId,
            productName: line.productName,
            productSku: line.productSku,
            variantId: line.variantId,
            variantName: line.variantName,
            variantSku: line.variantSku,
            variantAttributes:
              line.variantAttributes === null
                ? Prisma.JsonNull
                : toInputJson(line.variantAttributes),
            regularUnitPriceMinor: line.regularUnitPriceMinor,
            unitPriceMinor: line.unitPriceMinor,
            discountAmountMinor: line.discountAmountMinor,
            quantity: line.quantity,
            lineTotalMinor: line.lineTotalMinor,
          })),
        });

        await transaction.payment.create({
          data: {
            orderId: order.id,
            status: "PENDING",
            amountMinor: totals.totalAmountMinor,
            currency: market.currency,
            provider: "CASH_ON_DELIVERY",
          },
        });

        await transaction.orderStatusHistory.create({
          data: {
            orderId: order.id,
            changedByUserId: user.id,
            fromStatus: null,
            toStatus: "PENDING",
            note: "Order placed with Cash on Delivery.",
          },
        });

        await reserveOrderInventory(
          transaction,
          order.id,
          user.id,
          market.code,
          cart.lines,
        );

        await transaction.cartItem.deleteMany({
          where: { cartId: cart.cartId },
        });

        return order.id;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2002" || error.code === "P2034")
    ) {
      const existingOrder = await db.order.findUnique({
        where: {
          userId_idempotencyKey: {
            userId: user.id,
            idempotencyKey: parsed.data.idempotencyKey,
          },
        },
        select: { id: true },
      });

      if (existingOrder) {
        orderId = existingOrder.id;
      } else {
        failure =
          error.code === "P2002"
            ? "checkout-conflict"
            : getCheckoutErrorCode(error) ?? "checkout-conflict";
      }
    } else {
      failure = getCheckoutErrorCode(error);
      if (!failure) {
        throw error;
      }
    }
  }

  if (!orderId) {
    redirect(`/checkout?notice=${encodeURIComponent(failure ?? "checkout-failed")}`);
  }

  revalidatePath("/cart");
  revalidatePath("/account/orders");
  revalidatePath(`/account/orders/${orderId}`);
  redirect(`/checkout/confirmation/${encodeURIComponent(orderId)}`);
}
