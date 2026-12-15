"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  MARKET_COOKIE_NAME,
  getMarketContext,
} from "@/modules/markets/market-context";
import { marketCodeSchema } from "@/lib/validations/market";

export async function setStoreMarket(formData: FormData) {
  const parsed = marketCodeSchema.safeParse(formData.get("marketCode"));

  if (!parsed.success) {
    redirect("/shop?notice=invalid-market");
  }

  const market = await getMarketContext(parsed.data);

  (await cookies()).set(MARKET_COOKIE_NAME, market.code, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  redirect("/shop");
}
