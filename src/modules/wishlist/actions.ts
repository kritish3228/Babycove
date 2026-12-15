"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentSession } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import {
  wishlistItemSchema,
  wishlistProductSchema,
} from "@/modules/shopping/validation";

function getSafeReturnPath(value: string | undefined) {
  if (
    value === "/shop" ||
    value === "/wishlist" ||
    (value !== undefined && /^\/products\/[a-z0-9-]+$/.test(value))
  ) {
    return value;
  }

  return "/wishlist";
}

function wishlistRedirect(path: string, notice: string): never {
  const separator = path.includes("?") ? "&" : "?";
  redirect(`${path}${separator}notice=${notice}`);
}

export async function addWishlistProduct(formData: FormData) {
  const parsed = wishlistProductSchema.safeParse({
    productId: formData.get("productId"),
    returnTo: formData.get("returnTo"),
  });

  if (!parsed.success) {
    redirect("/wishlist?notice=invalid-item");
  }

  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  const product = await getDb().product.findUnique({
    where: { id: parsed.data.productId, status: "ACTIVE" },
    select: {
      category: {
        select: {
          isActive: true,
          parent: { select: { isActive: true } },
        },
      },
    },
  });

  if (
    !product?.category.isActive ||
    (product.category.parent && !product.category.parent.isActive)
  ) {
    wishlistRedirect(getSafeReturnPath(parsed.data.returnTo), "unavailable");
  }

  try {
    await getDb().wishlistItem.upsert({
      where: {
        userId_productId: {
          userId: session.user.id,
          productId: parsed.data.productId,
        },
      },
      create: {
        userId: session.user.id,
        productId: parsed.data.productId,
      },
      update: {},
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2003" || error.code === "P2025")
    ) {
      wishlistRedirect(getSafeReturnPath(parsed.data.returnTo), "unavailable");
    }

    throw error;
  }

  revalidatePath("/wishlist");
  wishlistRedirect(getSafeReturnPath(parsed.data.returnTo), "saved");
}

export async function removeWishlistItem(formData: FormData) {
  const parsed = wishlistItemSchema.safeParse({
    wishlistItemId: formData.get("wishlistItemId"),
  });

  if (!parsed.success) {
    redirect("/wishlist?notice=invalid-item");
  }

  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  await getDb().wishlistItem.deleteMany({
    where: {
      id: parsed.data.wishlistItemId,
      userId: session.user.id,
    },
  });

  revalidatePath("/wishlist");
  redirect("/wishlist?notice=removed");
}
