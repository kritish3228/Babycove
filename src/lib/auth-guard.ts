import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";

import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function getCurrentSession() {
  const requestHeaders = await headers();

  return getAuth().api.getSession({
    headers: requestHeaders,
  });
}

export async function requireUser() {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  return session.user;
}

export async function requireRole(role: UserRole) {
  const user = await requireUser();
  const databaseUser = await getDb().user.findUnique({
    where: { id: user.id },
    select: { role: true },
  });

  if (!databaseUser || databaseUser.role !== role) {
    redirect("/");
  }

  return user;
}

export function requireAdmin() {
  return requireRole(UserRole.ADMIN);
}

export async function isCurrentAdmin() {
  const session = await getCurrentSession();

  if (!session) {
    return false;
  }

  const databaseUser = await getDb().user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  return databaseUser?.role === UserRole.ADMIN;
}
