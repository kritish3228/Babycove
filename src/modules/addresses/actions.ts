"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { MarketCode } from "@/config/markets";
import { markets } from "@/config/markets";
import { requireUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getMarketCodeForCountryCode } from "@/modules/addresses/logic";
import {
  addressFormReturnSchema,
  addressIdSchema,
  parseAddressInput,
} from "@/modules/addresses/validation";
import { getSelectedMarketCode } from "@/modules/markets/market-context";

function addressInput(formData: FormData) {
  return {
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    region: formData.get("region"),
    district: formData.get("district"),
    municipality: formData.get("municipality"),
    wardNumber: formData.get("wardNumber"),
    line1: formData.get("line1"),
    line2: formData.get("line2"),
    city: formData.get("city"),
    postalCode: formData.get("postalCode"),
    deliveryInstructions: formData.get("deliveryInstructions"),
  };
}

function redirectToAddressResult(
  returnTo: "addresses" | "checkout",
  addressId: string,
  notice: string,
): never {
  if (returnTo === "checkout") {
    redirect(`/checkout?addressId=${encodeURIComponent(addressId)}&notice=${notice}`);
  }

  redirect(`/account/addresses?notice=${notice}`);
}

export async function saveAddress(
  addressId: string | null,
  formData: FormData,
) {
  const user = await requireUser();
  const returnTo = addressFormReturnSchema.safeParse(formData.get("returnTo"));

  if (!returnTo.success) {
    redirect("/account/addresses?notice=invalid-address");
  }

  let marketCode: MarketCode;
  let existingAddressId: string | null = null;

  if (addressId !== null) {
    const parsedId = addressIdSchema.safeParse(addressId);
    if (!parsedId.success) {
      redirect("/account/addresses?notice=invalid-address");
    }

    const existing = await getDb().address.findFirst({
      where: { id: parsedId.data, userId: user.id },
      select: { id: true, countryCode: true },
    });

    if (!existing) {
      redirect("/account/addresses?notice=address-not-found");
    }

    const existingMarketCode = getMarketCodeForCountryCode(existing.countryCode);
    if (!existingMarketCode) {
      redirect("/account/addresses?notice=address-market-invalid");
    }

    marketCode = existingMarketCode;
    existingAddressId = existing.id;
  } else {
    marketCode = await getSelectedMarketCode();
  }

  const parsedAddress = parseAddressInput(addressInput(formData), marketCode);
  if (!parsedAddress.success) {
    redirect("/account/addresses?notice=invalid-address");
  }

  const countryCode = markets[marketCode].countryCode;
  const data = {
    fullName: parsedAddress.data.fullName,
    phone: parsedAddress.data.phone,
    line1: parsedAddress.data.line1,
    line2: parsedAddress.data.line2,
    city: parsedAddress.data.city,
    region: parsedAddress.data.region,
    postalCode: parsedAddress.data.postalCode,
    countryCode,
    district: parsedAddress.data.district,
    municipality: parsedAddress.data.municipality,
    wardNumber: parsedAddress.data.wardNumber,
    deliveryInstructions: parsedAddress.data.deliveryInstructions,
  };

  let saved: { id: string };
  try {
    saved = existingAddressId
      ? await getDb().address.update({
          where: { id: existingAddressId, userId: user.id },
          data,
          select: { id: true },
        })
      : await getDb().address.create({
          data: { ...data, userId: user.id },
          select: { id: true },
        });

  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {
        redirect("/account/addresses?notice=address-not-found");
      }
    }

    throw error;
  }

  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  redirectToAddressResult(
    returnTo.data,
    saved.id,
    existingAddressId ? "address-updated" : "address-saved",
  );
}
