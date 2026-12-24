import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LogoutButton } from "@/components/auth/logout-button";
import { requireUser } from "@/lib/auth-guard";

export const metadata: Metadata = {
  title: "Your account",
  description: "View your BabyCove account details.",
};

export default function AccountPage() {
  return (
    <main className="account-page section-shell">
      <Suspense
        fallback={<p className="account-loading">Loading your account…</p>}
      >
        <AccountDetails />
      </Suspense>
    </main>
  );
}

async function AccountDetails() {
  const user = await requireUser();

  return (
    <section aria-labelledby="account-title" className="account-card">
      <p className="eyebrow">Your BabyCove account</p>
      <h1 id="account-title">
        Welcome{user.name ? `, ${user.name}` : " back"}.
      </h1>
      <p className="account-card__intro">
        Your account information is shown below.
      </p>
      <dl className="account-details">
        <div>
          <dt>Name</dt>
          <dd>{user.name || "Not provided"}</dd>
        </div>
        <div>
          <dt>Email address</dt>
          <dd>{user.email}</dd>
        </div>
      </dl>
      <p className="account-wishlist-link">
        <Link href="/wishlist">View your wishlist</Link>
      </p>
      <p className="account-wishlist-link">
        <Link href="/account/addresses">Manage delivery addresses</Link>
      </p>
      <p className="account-wishlist-link">
        <Link href="/account/orders">View your orders</Link>
      </p>
      <p className="account-wishlist-link">
        <Link href="/account/reviews">View your reviews</Link>
      </p>
      <LogoutButton />
    </section>
  );
}
