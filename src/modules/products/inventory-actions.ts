"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { MarketCode } from "@/config/markets";
import { requireAdmin } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { marketCodeSchema } from "@/lib/validations/market";
import {
  parseInventoryAdjustmentForm,
  parseInventoryThresholdForm,
} from "@/modules/products/validation";

class InventoryActionError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

function inventoryErrorCode(error: unknown) {
  if (error instanceof InventoryActionError) {
    return error.code;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2034") {
      return "stock-conflict";
    }

    if (error.code === "P2025" || error.code === "P2003") {
      return "inventory-not-found";
    }
  }

  return null;
}

export async function adjustInventory(
  productId: string,
  variantId: string | null,
  formData: FormData,
) {
  const admin = await requireAdmin();
  const parsed = parseInventoryAdjustmentForm(formData);

  if (!parsed.success) {
    redirect(`/admin/products/${encodeURIComponent(productId)}?notice=invalid-stock`);
  }

  try {
    await getDb().$transaction(
      async (transaction) => {
        const inventory = await transaction.inventory.findFirst({
          where: {
            productId,
            variantId,
            marketCode: parsed.data.marketCode,
          },
        });

        if (!inventory) {
          throw new InventoryActionError("inventory-not-found");
        }

        if (parsed.data.newQuantity < inventory.reservedQuantity) {
          throw new InventoryActionError("below-reserved");
        }

        if (parsed.data.newQuantity === inventory.quantity) {
          throw new InventoryActionError("unchanged");
        }

        const update = await transaction.inventory.updateMany({
          where: {
            id: inventory.id,
            quantity: inventory.quantity,
            reservedQuantity: inventory.reservedQuantity,
          },
          data: { quantity: parsed.data.newQuantity },
        });

        if (update.count !== 1) {
          throw new InventoryActionError("stock-conflict");
        }

        await transaction.inventoryAdjustment.create({
          data: {
            inventoryId: inventory.id,
            adminId: admin.id,
            previousQuantity: inventory.quantity,
            newQuantity: parsed.data.newQuantity,
            reason: parsed.data.reason,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    const code = inventoryErrorCode(error);

    if (code) {
      redirect(`/admin/products/${encodeURIComponent(productId)}?notice=${code}`);
    }

    throw error;
  }

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/admin/products");
  redirect(`/admin/products/${encodeURIComponent(productId)}?notice=stock-updated`);
}

export async function updateInventoryThreshold(
  productId: string,
  variantId: string | null,
  marketCode: MarketCode,
  formData: FormData,
) {
  await requireAdmin();
  const parsedMarketCode = marketCodeSchema.safeParse(marketCode);
  if (!parsedMarketCode.success) {
    redirect(`/admin/products/${encodeURIComponent(productId)}?notice=invalid-stock`);
  }

  const parsed = parseInventoryThresholdForm(formData);

  if (!parsed.success) {
    redirect(`/admin/products/${encodeURIComponent(productId)}?notice=invalid-stock`);
  }

  const result = await getDb().inventory.updateMany({
    where: {
      productId,
      variantId,
      marketCode: parsedMarketCode.data,
    },
    data: { lowStockThreshold: parsed.data.threshold },
  });

  if (result.count !== 1) {
    redirect(`/admin/products/${encodeURIComponent(productId)}?notice=inventory-not-found`);
  }

  revalidatePath(`/admin/products/${productId}`);
  redirect(`/admin/products/${encodeURIComponent(productId)}?notice=threshold-updated`);
}
