import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AddressForm } from "@/components/addresses/address-form";
import { getMarketCodeForCountryCode } from "@/modules/addresses/logic";
import { getCustomerAddresses } from "@/modules/addresses/data";
import { saveAddress } from "@/modules/addresses/actions";
import { requireUser } from "@/lib/auth-guard";
import { getSelectedMarketCode } from "@/modules/markets/market-context";
import { markets } from "@/config/markets";

export const metadata: Metadata = {
  title: "Delivery addresses",
  description: "Manage your BabyCove delivery addresses.",
};

const notices: Record<string, string> = {
  "address-saved": "Your address has been saved.",
  "address-updated": "Your address has been updated.",
  "invalid-address": "Check the address details and try again.",
  "address-not-found": "That address could not be found.",
  "address-market-invalid": "That address is not configured for a supported market.",
};

type SearchParams = Record<string, string | string[] | undefined>;

export default function AddressesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <main className="account-page section-shell">
      <Suspense fallback={<p className="account-loading">Loading your addresses…</p>}>
        <AddressContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AddressContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [user, marketCode, params] = await Promise.all([
    requireUser(),
    getSelectedMarketCode(),
    searchParams,
  ]);
  const [addresses] = await Promise.all([getCustomerAddresses(user.id)]);
  const notice =
    typeof params.notice === "string" ? notices[params.notice] : undefined;
  const returnTo = params.returnTo === "checkout" ? "checkout" : "addresses";
  const createAction = saveAddress.bind(null, null);

  return (
    <section className="account-card address-management">
      <p className="eyebrow">Your BabyCove account</p>
      <div className="order-page-heading">
        <div>
          <h1>Delivery addresses</h1>
          <p>Addresses are saved to your account and validated for their market.</p>
        </div>
        <Link className="text-button" href="/account">
          Back to account
        </Link>
      </div>
      {notice ? (
        <p className="storefront-notice" role="status">
          {notice}
        </p>
      ) : null}
      {addresses.length > 0 ? (
        <div className="address-list">
          {addresses.map((address) => {
            const addressMarketCode = getMarketCodeForCountryCode(
              address.countryCode,
            );
            if (!addressMarketCode) {
              return (
                <article className="address-card" key={address.id}>
                  <h2>{address.fullName}</h2>
                  <p>This saved address uses an unsupported market.</p>
                </article>
              );
            }

            return (
              <details className="address-card" key={address.id}>
                <summary>
                  <strong>{address.fullName}</strong>
                  <span>
                    {markets[addressMarketCode].name} · {address.city}
                  </span>
                </summary>
                <AddressForm
                  action={saveAddress.bind(null, address.id)}
                  address={address}
                  market={markets[addressMarketCode]}
                  returnTo="addresses"
                  title="Edit address"
                />
              </details>
            );
          })}
        </div>
      ) : (
        <p className="catalog-empty">
          No saved addresses yet. Add one to continue to checkout.
        </p>
      )}
      <AddressForm
        action={createAction}
        market={markets[marketCode]}
        returnTo={returnTo}
        title={`Add a ${markets[marketCode].name} address`}
      />
      {returnTo === "checkout" ? (
        <p>
          <Link href="/checkout">Return to checkout</Link>
        </p>
      ) : null}
    </section>
  );
}
