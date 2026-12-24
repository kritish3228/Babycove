import "server-only";

import { io } from "next/cache";

import { DEFAULT_MARKET_CODE, markets, type MarketCode } from "@/config/markets";
import { getDb } from "@/lib/db";
import { marketCodeSchema } from "@/lib/validations/market";

export type MarketContext = Awaited<ReturnType<typeof getMarketContext>>;

export async function getSelectedMarketCode(): Promise<MarketCode> {
  return DEFAULT_MARKET_CODE;
}

export async function getMarketContext(
  marketCode: MarketCode = DEFAULT_MARKET_CODE,
) {
  const parsedMarketCode = marketCodeSchema.safeParse(marketCode);
  if (!parsedMarketCode.success) {
    throw new Error("Only the Nepal (NP) market is supported.");
  }

  await io();

  const code = parsedMarketCode.data;
  const market = await getDb().market.findUnique({
    where: { code },
    select: { code: true, currency: true, isActive: true },
  });

  if (!market || !market.isActive || market.currency !== markets[code].currency) {
    throw new Error("The Nepal market is not configured for shopping.");
  }

  return {
    code,
    currency: markets[code].currency,
    locale: markets[code].locale,
    timezone: markets[code].timezone,
    name: markets[code].name,
  };
}

export async function getRequestMarketContext() {
  return getMarketContext(DEFAULT_MARKET_CODE);
}
