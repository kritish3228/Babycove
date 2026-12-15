import "server-only";

import type { Prisma } from "@prisma/client";
import { io } from "next/cache";

import { getDb } from "@/lib/db";
import type { OrderSearchFilters } from "@/modules/orders/validation";

export async function getCustomerOrders(userId: string) {
  await io();

  return getDb().order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      market: { select: { code: true, currency: true } },
      payments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true, amountMinor: true, currency: true },
      },
      _count: { select: { items: true } },
    },
  });
}

export async function getCustomerOrder(userId: string, orderId: string) {
  await io();

  return getDb().order.findFirst({
    where: { id: orderId, userId },
    include: {
      market: { select: { code: true, currency: true } },
      items: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "asc" } },
      statusHistory: {
        orderBy: { createdAt: "asc" },
        include: {
          changedBy: { select: { name: true } },
        },
      },
    },
  });
}

export async function getAdminOrders(filters: OrderSearchFilters) {
  await io();

  const where: Prisma.OrderWhereInput = {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.marketCode ? { marketCode: filters.marketCode } : {}),
    ...(filters.paymentStatus
      ? { payments: { some: { status: filters.paymentStatus } } }
      : {}),
  };

  if (filters.q) {
    where.OR = [
      { id: { contains: filters.q, mode: "insensitive" } },
      { deliveryRecipientName: { contains: filters.q, mode: "insensitive" } },
      { deliveryPhone: { contains: filters.q, mode: "insensitive" } },
      { user: { email: { contains: filters.q, mode: "insensitive" } } },
      { user: { name: { contains: filters.q, mode: "insensitive" } } },
      {
        items: {
          some: {
            productName: { contains: filters.q, mode: "insensitive" },
          },
        },
      },
    ];
  }

  return getDb().order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { name: true, email: true } },
      market: { select: { code: true, currency: true } },
      payments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true, amountMinor: true, currency: true },
      },
      _count: { select: { items: true } },
    },
  });
}

export async function getAdminOrder(orderId: string) {
  await io();

  return getDb().order.findUnique({
    where: { id: orderId },
    include: {
      user: { select: { id: true, name: true, email: true } },
      market: { select: { code: true, currency: true } },
      items: { orderBy: { createdAt: "asc" } },
      payments: {
        orderBy: { createdAt: "asc" },
        include: {
          collectedBy: { select: { name: true, email: true } },
        },
      },
      statusHistory: {
        orderBy: { createdAt: "asc" },
        include: {
          changedBy: { select: { name: true, email: true } },
        },
      },
      inventoryAdjustments: {
        orderBy: { createdAt: "asc" },
        include: {
          inventory: { select: { marketCode: true } },
          admin: { select: { name: true, email: true } },
          actor: { select: { name: true, email: true } },
        },
      },
    },
  });
}
