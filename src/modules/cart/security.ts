import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

import { getCurrentSession } from "@/lib/auth-guard";

export const CART_COOKIE_NAME = "babycove-cart";

export type CartPrincipal =
  | { kind: "user"; userId: string }
  | { kind: "guest"; guestTokenHash: string };

function isGuestToken(value: string | undefined): value is string {
  return value !== undefined && /^[A-Za-z0-9_-]{43}$/.test(value);
}

export function hashGuestCartToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function getCartPrincipal(
  createGuestToken = false,
): Promise<CartPrincipal | null> {
  const session = await getCurrentSession();

  if (session) {
    return { kind: "user", userId: session.user.id };
  }

  const cookieStore = await cookies();
  const currentToken = cookieStore.get(CART_COOKIE_NAME)?.value;

  if (isGuestToken(currentToken)) {
    return {
      kind: "guest",
      guestTokenHash: hashGuestCartToken(currentToken),
    };
  }

  if (!createGuestToken) {
    return null;
  }

  const token = randomBytes(32).toString("base64url");
  cookieStore.set(CART_COOKIE_NAME, token, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return {
    kind: "guest",
    guestTokenHash: hashGuestCartToken(token),
  };
}
