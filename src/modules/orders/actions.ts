"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { MarketCode } from "@/config/markets";
import { requireAdmin } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { marketCodeSchema } from "@/lib/validations/market";
import {
  getInventoryAfterFulfillment,
  getReservedQuantityAfterChange,
} from "@/modules/checkout/logic";
import { canTransitionOrderStatus } from "@/modules/orders/transitions";
import {
  orderIdSchema,
  orderStatusUpdateSchema,
} from "@/modules/orders/validation";

class OrderActionError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

function getOrderActionErrorCode(error: unknown) {
  if (error instanceof OrderActionError) {
    return error.code;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2034" || error.code === "P2002") {
      return "order-conflict";
    }

    if (error.code === "P2025" || error.code === "P2003") {
      return "order-not-found";
    }
  }

  return null;
}

async function applyReservationTransition(
  transaction: Prisma.TransactionClient,
  orderId: string,
  adminId: string,
  items: Array<{
    productId: string;
    variantId: string | null;
    quantity: number;
  }>,
  marketCode: MarketCode,
  kind: "RELEASE" | "FULFILLMENT",
) {
  const quantities = new Map<
    string,
    { productId: string; variantId: string | null; quantity: number }
  >();

  for (const item of items) {
    const key = `${item.productId}:${item.variantId ?? "base"}`;
    const current = quantities.get(key);
    quantities.set(key, {
      productId: item.productId,
      variantId: item.variantId,
      quantity: (current?.quantity ?? 0) + item.quantity,
    });
  }

  for (const line of quantities.values()) {
    const inventory = await transaction.inventory.findFirst({
      where: {
        productId: line.productId,
        variantId: line.variantId,
        marketCode,
      },
    });

    if (!inventory) {
      throw new OrderActionError("reservation-not-found");
    }

    const reservation = await transaction.inventoryAdjustment.findUnique({
      where: {
        orderId_inventoryId_type: {
          orderId,
          inventoryId: inventory.id,
          type: "RESERVATION",
        },
      },
      select: {
        previousReservedQuantity: true,
        newReservedQuantity: true,
      },
    });
    const priorEvent = await transaction.inventoryAdjustment.findUnique({
      where: {
        orderId_inventoryId_type: {
          orderId,
          inventoryId: inventory.id,
          type: kind,
        },
      },
      select: { id: true },
    });

    if (
      !reservation ||
      reservation.previousReservedQuantity === null ||
      reservation.newReservedQuantity === null ||
      reservation.newReservedQuantity - reservation.previousReservedQuantity !==
        line.quantity ||
      priorEvent
    ) {
      throw new OrderActionError("reservation-state-invalid");
    }

    if (kind === "RELEASE") {
      const nextReservedQuantity = getReservedQuantityAfterChange(
        inventory.quantity,
        inventory.reservedQuantity,
        line.quantity,
        "release",
      );

      if (nextReservedQuantity === null) {
        throw new OrderActionError("reservation-state-invalid");
      }

      const updated = await transaction.inventory.updateMany({
        where: {
          id: inventory.id,
          quantity: inventory.quantity,
          reservedQuantity: inventory.reservedQuantity,
        },
        data: { reservedQuantity: { decrement: line.quantity } },
      });

      if (updated.count !== 1) {
        throw new OrderActionError("order-conflict");
      }

      await transaction.inventoryAdjustment.create({
        data: {
          inventoryId: inventory.id,
          adminId,
          actorUserId: adminId,
          orderId,
          type: "RELEASE",
          previousQuantity: inventory.quantity,
          newQuantity: inventory.quantity,
          previousReservedQuantity: inventory.reservedQuantity,
          newReservedQuantity: nextReservedQuantity,
          reason: "Released after order cancellation.",
        },
      });
    } else {
      const nextInventory = getInventoryAfterFulfillment(
        inventory.quantity,
        inventory.reservedQuantity,
        line.quantity,
      );

      if (!nextInventory) {
        throw new OrderActionError("reservation-state-invalid");
      }

      const updated = await transaction.inventory.updateMany({
        where: {
          id: inventory.id,
          quantity: inventory.quantity,
          reservedQuantity: inventory.reservedQuantity,
        },
        data: {
          quantity: { decrement: line.quantity },
          reservedQuantity: { decrement: line.quantity },
        },
      });

      if (updated.count !== 1) {
        throw new OrderActionError("order-conflict");
      }

      await transaction.inventoryAdjustment.create({
        data: {
          inventoryId: inventory.id,
          adminId,
          actorUserId: adminId,
          orderId,
          type: "FULFILLMENT",
          previousQuantity: inventory.quantity,
          newQuantity: nextInventory.quantity,
          previousReservedQuantity: inventory.reservedQuantity,
          newReservedQuantity: nextInventory.reservedQuantity,
          reason: "Reserved stock consumed when order shipped.",
        },
      });
    }
  }
}

export async function transitionOrderStatus(
  orderId: string,
  formData: FormData,
) {
  const admin = await requireAdmin();
  const validOrderId = orderIdSchema.safeParse(orderId);
  const update = orderStatusUpdateSchema.safeParse({
    status: formData.get("status"),
    note: formData.get("note"),
  });

  if (!validOrderId.success || !update.success) {
    redirect("/admin/orders?notice=invalid-order-update");
  }

  let failure: string | null = null;

  try {
    await getDb().$transaction(
      async (transaction) => {
        const order = await transaction.order.findUnique({
          where: { id: validOrderId.data },
          select: {
            status: true,
            marketCode: true,
            items: {
              select: {
                productId: true,
                variantId: true,
                quantity: true,
              },
            },
          },
        });

        if (!order) {
          throw new OrderActionError("order-not-found");
        }

        if (!canTransitionOrderStatus(order.status, update.data.status)) {
          throw new OrderActionError("invalid-transition");
        }

        const updated = await transaction.order.updateMany({
          where: { id: validOrderId.data, status: order.status },
          data: { status: update.data.status },
        });

        if (updated.count !== 1) {
          throw new OrderActionError("order-conflict");
        }

        if (
          update.data.status === "CANCELLED" ||
          update.data.status === "SHIPPED"
        ) {
          const parsedOrderMarket = marketCodeSchema.safeParse(order.marketCode);
          if (!parsedOrderMarket.success) {
            throw new OrderActionError("invalid-transition");
          }

          await applyReservationTransition(
            transaction,
            validOrderId.data,
            admin.id,
            order.items,
            parsedOrderMarket.data,
            update.data.status === "CANCELLED" ? "RELEASE" : "FULFILLMENT",
          );
        }

        await transaction.orderStatusHistory.create({
          data: {
            orderId: validOrderId.data,
            changedByUserId: admin.id,
            fromStatus: order.status,
            toStatus: update.data.status,
            note: update.data.note,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    failure = getOrderActionErrorCode(error);
    if (!failure) {
      throw error;
    }
  }

  if (failure) {
    redirect(
      `/admin/orders/${encodeURIComponent(validOrderId.data)}?notice=${failure}`,
    );
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${validOrderId.data}`);
  revalidatePath("/account/orders");
  revalidatePath(`/account/orders/${validOrderId.data}`);
  redirect(
    `/admin/orders/${encodeURIComponent(validOrderId.data)}?notice=order-status-updated`,
  );
}

export async function collectCodPayment(orderId: string) {
  const admin = await requireAdmin();
  const validOrderId = orderIdSchema.safeParse(orderId);

  if (!validOrderId.success) {
    redirect("/admin/orders?notice=invalid-order");
  }

  let failure: string | null = null;

  try {
    await getDb().$transaction(
      async (transaction) => {
        const order = await transaction.order.findUnique({
          where: { id: validOrderId.data },
          select: {
            status: true,
            paymentMethod: true,
            totalAmountMinor: true,
            currency: true,
          },
        });

        if (!order) {
          throw new OrderActionError("order-not-found");
        }

        if (
          order.paymentMethod !== "CASH_ON_DELIVERY" ||
          order.status !== "DELIVERED"
        ) {
          throw new OrderActionError("cod-not-collectable");
        }

        const payment = await transaction.payment.findFirst({
          where: { orderId: validOrderId.data },
          orderBy: { createdAt: "desc" },
        });

        if (
          !payment ||
          payment.amountMinor !== order.totalAmountMinor ||
          payment.currency !== order.currency
        ) {
          throw new OrderActionError("payment-record-invalid");
        }

        if (payment.status === "SUCCEEDED") {
          return;
        }

        if (payment.status !== "PENDING") {
          throw new OrderActionError("payment-not-collectable");
        }

        const collected = await transaction.payment.updateMany({
          where: { id: payment.id, status: "PENDING" },
          data: {
            status: "SUCCEEDED",
            collectedByUserId: admin.id,
            collectedAt: new Date(),
          },
        });

        if (collected.count !== 1) {
          const current = await transaction.payment.findUnique({
            where: { id: payment.id },
            select: { status: true },
          });
          if (current?.status !== "SUCCEEDED") {
            throw new OrderActionError("order-conflict");
          }
        }
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    failure = getOrderActionErrorCode(error);
    if (!failure) {
      throw error;
    }
  }

  if (failure) {
    redirect(
      `/admin/orders/${encodeURIComponent(validOrderId.data)}?notice=${failure}`,
    );
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${validOrderId.data}`);
  revalidatePath(`/account/orders/${validOrderId.data}`);
  redirect(`/admin/orders/${encodeURIComponent(validOrderId.data)}?notice=cod-collected`);
}
