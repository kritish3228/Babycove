import "server-only";

import type { Prisma } from "@prisma/client";
import { io } from "next/cache";

import type { MarketCode } from "@/config/markets";
import { markets } from "@/config/markets";
import { getDb } from "@/lib/db";
import {
  findMostSpecificShippingZone,
  getShippingAvailability,
  type ShippingLocation,
} from "@/modules/shipping/logic";

type ShippingZoneDatabase = Pick<Prisma.TransactionClient, "shippingZone">;

export async function getShippingQuote(
  database: ShippingZoneDatabase,
  marketCode: MarketCode,
  location: ShippingLocation,
) {
  const zones = await database.shippingZone.findMany({
    where: {
      marketCode,
      region: { equals: location.region, mode: "insensitive" },
    },
    orderBy: { slug: "asc" },
    select: {
      slug: true,
      name: true,
      region: true,
      district: true,
      municipality: true,
      feeAmountMinor: true,
      currency: true,
      isAvailable: true,
    },
  });
  const zone = findMostSpecificShippingZone(zones, location);

  return getShippingAvailability(zone, markets[marketCode].currency);
}

export async function getCheckoutShippingQuote(
  marketCode: MarketCode,
  location: ShippingLocation,
) {
  await io();
  return getShippingQuote(getDb(), marketCode, location);
}

export async function getAdminShippingZones(marketCode: MarketCode) {
  await io();

  return getDb().shippingZone.findMany({
    where: { marketCode },
    orderBy: [
      { region: "asc" },
      { district: "asc" },
      { municipality: "asc" },
    ],
  });
}
