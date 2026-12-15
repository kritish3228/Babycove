import "server-only";

import { io } from "next/cache";
import { cookies } from "next/headers";

import type { MarketCode } from "@/config/markets";
import { markets } from "@/config/markets";
import { getDb } from "@/lib/db";
import { marketCodeSchema } from "@/lib/validations/market";

export const MARKET_COOKIE_NAME = "babycove-market";

export type MarketContext = Awaited<ReturnType<typeof getMarketContext>>;

export async function getSelectedMarketCode(): Promise<MarketCode> {
  const value = (await cookies()).get(MARKET_COOKIE_NAME)?.value;
  const parsed = marketCodeSchema.safeParse(value);

  return parsed.success ? parsed.data : "NP";
}

export async function getMarketContext(marketCode: MarketCode) {
  await io();

  const market = await getDb().market.findUnique({
    where: { code: marketCode },
    select: { code: true, currency: true, isActive: true },
  });

  if (
    !market ||
    !market.isActive ||
    market.currency !== markets[marketCode].currency
  ) {
    throw new Error("The selected market is not configured for shopping.");
  }

  return {
    code: marketCode,
    currency: markets[marketCode].currency,
    locale: markets[marketCode].locale,
    name: markets[marketCode].name,
  };
}

export async function getRequestMarketContext() {
  const marketCode = await getSelectedMarketCode();
  return getMarketContext(marketCode);
}
