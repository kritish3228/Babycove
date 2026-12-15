import "server-only";

import { io } from "next/cache";

import { getDb } from "@/lib/db";

export async function getActiveCategories() {
  await io();

  return getDb().category.findMany({
    where: { isActive: true, parentId: null },
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
}

export async function getCategories() {
  await io();

  return getDb().category.findMany({
    orderBy: [{ parentId: "asc" }, { name: "asc" }],
    include: { parent: { select: { id: true, name: true, isActive: true } } },
  });
}
