"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createHash } from "node:crypto";

import { markets, type MarketCode } from "@/config/markets";
import { requireAdmin } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { parseShippingZoneForm } from "@/modules/shipping/validation";

function createZoneSlug(
  marketCode: string,
  region: string,
  district: string,
  municipality: string,
) {
  const canonicalLocation = [marketCode, region, district, municipality]
    .map((value) => value.trim().normalize("NFKC").toLocaleLowerCase("en"))
    .join("|");
  const hash = createHash("sha256")
    .update(canonicalLocation)
    .digest("hex")
    .slice(0, 16);

  return `shipping-${marketCode.toLowerCase()}-${hash}`;
}

function handleShippingZoneError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      redirect("/admin/shipping?notice=duplicate-zone");
    }

    if (error.code === "P2003" || error.code === "P2025") {
      redirect("/admin/shipping?notice=invalid-market-or-zone");
    }
  }

  throw error;
}

async function assertMarketAvailable(marketCode: MarketCode) {
  const market = await getDb().market.findUnique({
    where: { code: marketCode },
    select: { currency: true, isActive: true },
  });

  if (
    !market ||
    !market.isActive ||
    market.currency !== markets[marketCode].currency
  ) {
    redirect("/admin/shipping?notice=market-unavailable");
  }

  return market.currency;
}

export async function createShippingZone(formData: FormData) {
  await requireAdmin();
  const parsed = parseShippingZoneForm(formData);

  if (!parsed.success) {
    redirect("/admin/shipping?notice=invalid-zone");
  }

  const currency = await assertMarketAvailable(parsed.data.marketCode);
  const slug = createZoneSlug(
    parsed.data.marketCode,
    parsed.data.region,
    parsed.data.district,
    parsed.data.municipality,
  );

  try {
    await getDb().shippingZone.create({
      data: {
        slug,
        name: parsed.data.name,
        marketCode: parsed.data.marketCode,
        currency,
        region: parsed.data.region,
        district: parsed.data.district || null,
        municipality: parsed.data.municipality || null,
        feeAmountMinor: parsed.data.feeAmountMinor,
        isAvailable: parsed.data.isAvailable,
      },
    });
  } catch (error) {
    handleShippingZoneError(error);
  }

  revalidatePath("/admin/shipping");
  revalidatePath("/checkout");
  redirect("/admin/shipping?notice=zone-created");
}

export async function updateShippingZone(
  zoneId: string,
  formData: FormData,
) {
  await requireAdmin();
  const parsed = parseShippingZoneForm(formData);

  if (!parsed.success || !zoneId.trim() || zoneId.length > 128) {
    redirect("/admin/shipping?notice=invalid-zone");
  }

  const currency = await assertMarketAvailable(parsed.data.marketCode);
  const slug = createZoneSlug(
    parsed.data.marketCode,
    parsed.data.region,
    parsed.data.district,
    parsed.data.municipality,
  );

  try {
    await getDb().shippingZone.update({
      where: { id: zoneId },
      data: {
        slug,
        name: parsed.data.name,
        marketCode: parsed.data.marketCode,
        currency,
        region: parsed.data.region,
        district: parsed.data.district || null,
        municipality: parsed.data.municipality || null,
        feeAmountMinor: parsed.data.feeAmountMinor,
        isAvailable: parsed.data.isAvailable,
      },
    });
  } catch (error) {
    handleShippingZoneError(error);
  }

  revalidatePath("/admin/shipping");
  revalidatePath("/checkout");
  revalidatePath("/account/orders");
  redirect("/admin/shipping?notice=zone-updated");
}
