import "server-only";

import { io } from "next/cache";

import { getDb } from "@/lib/db";

export async function getCustomerAddresses(userId: string) {
  await io();

  return getDb().address.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getCustomerAddressesForMarket(
  userId: string,
  countryCode: string,
) {
  await io();

  return getDb().address.findMany({
    where: { userId, countryCode },
    orderBy: { updatedAt: "desc" },
  });
}
