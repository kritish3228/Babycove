import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AddressForm } from "@/components/addresses/address-form";
import { DeleteAddressForm } from "@/components/addresses/delete-address-form";
import { getMarketCodeForCountryCode } from "@/modules/addresses/logic";
import { getCustomerAddresses } from "@/modules/addresses/data";
import { deleteAddress, saveAddress } from "@/modules/addresses/actions";
import { addressIdSchema } from "@/modules/addresses/validation";
import { requireUser } from "@/lib/auth-guard";

export const metadata: Metadata = {
  title: "Delivery addresses",
  description: "Manage your Nepal delivery addresses for BabyCove.",
};

const notices: Record<string, string> = {
  "address-saved": "Your address has been saved.",
  "address-updated": "Your address has been updated.",
  "address-deleted": "Your address has been deleted.",
  "address-delete-failed": "The address could not be deleted. Try again.",
  "invalid-address": "Check the Nepal address details and try again.",
  "address-not-found": "That address could not be found.",
  "address-market-invalid": "Only Nepal (NP) delivery addresses are supported.",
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
  const [user, params] = await Promise.all([
    requireUser(),
    searchParams,
  ]);
  const addresses = await getCustomerAddresses(user.id);
  const notice =
    typeof params.notice === "string" ? notices[params.notice] : undefined;
  const returnTo = params.returnTo === "checkout" ? "checkout" : "addresses";
  const parsedSelectedAddressId = addressIdSchema.safeParse(params.addressId);
  const selectedAddressId = parsedSelectedAddressId.success
    ? parsedSelectedAddressId.data
    : null;
  const createAction = saveAddress.bind(null, null);

  return (
    <section className="account-card address-management">
      <p className="eyebrow">Your BabyCove account</p>
      <div className="order-page-heading">
        <div>
          <h1>Delivery addresses</h1>
          <p>BabyCove delivers exclusively within configured areas of Nepal.</p>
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
                  <p>
                    This saved address is outside Nepal and can no longer be
                    used for checkout.
                  </p>
                  <DeleteAddressForm
                    action={deleteAddress.bind(null, address.id)}
                    returnTo={returnTo}
                    selectedAddressId={selectedAddressId}
                  />
                </article>
              );
            }

            return (
              <details className="address-card" key={address.id}>
                <summary>
                  <strong>{address.fullName}</strong>
                  <span>Nepal · {address.city}</span>
                </summary>
                <AddressForm
                  action={saveAddress.bind(null, address.id)}
                  address={address}
                  returnTo={returnTo}
                  title="Edit address"
                />
                <DeleteAddressForm
                  action={deleteAddress.bind(null, address.id)}
                  returnTo={returnTo}
                  selectedAddressId={selectedAddressId}
                />
              </details>
            );
          })}
        </div>
      ) : (
        <p className="catalog-empty">
          No saved addresses yet. Add a Nepal delivery address to continue to checkout.
        </p>
      )}
      <AddressForm
        action={createAction}
        returnTo={returnTo}
        title="Add a Nepal address"
      />
      {returnTo === "checkout" ? (
        <p>
          <Link href="/checkout">Return to checkout</Link>
        </p>
      ) : null}
    </section>
  );
}
