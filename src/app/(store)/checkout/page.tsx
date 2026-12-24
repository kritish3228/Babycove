import type { Metadata } from "next";
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { io } from "next/cache";
import { Suspense } from "react";

import { requireUser } from "@/lib/auth-guard";
import { getCustomerAddressesForMarket } from "@/modules/addresses/data";
import { getRequestMarketContext } from "@/modules/markets/market-context";
import { formatMinorUnits } from "@/modules/products/pricing";
import { CheckoutDataError, getCheckoutCartQuote } from "@/modules/checkout/data";
import {
  calculateCheckoutTotals,
  resolveCheckoutAddressSelection,
} from "@/modules/checkout/logic";
import { placeOrder } from "@/modules/checkout/actions";
import { getCheckoutShippingQuote } from "@/modules/shipping/data";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Review your delivery details and BabyCove order.",
};

const notices: Record<string, string> = {
  "invalid-checkout": "Review your delivery selection and try again.",
  "empty-cart": "Your bag is empty.",
  "product-unavailable": "A product in your bag is no longer available.",
  "variant-unavailable": "A selected product option is no longer available.",
  "price-unavailable": "A product is not currently priced in NPR.",
  "invalid-quantity": "A product quantity is invalid.",
  "insufficient-stock": "Stock changed. Update your bag and try again.",
  "invalid-market": "BabyCove only accepts orders in Nepal (NP).",
  "invalid-currency": "BabyCove only accepts checkout in NPR.",
  "invalid-country": "BabyCove only delivers within Nepal (NP).",
  "address-not-found": "Choose a saved Nepal delivery address.",
  "address-invalid": "Your saved address needs updating before checkout.",
  "address-deleted": "Address deleted. Review your delivery selection before continuing.",
  "address-delete-failed": "The address could not be deleted. Try again.",
  "delivery-not-configured": "Delivery has not been configured for this area yet.",
  "delivery-unavailable": "Delivery is not currently available for this area.",
  "checkout-conflict": "Stock or order data changed. Review your bag and try again.",
  "checkout-data-changed": "Checkout details changed. Review your address and bag.",
  "checkout-total-invalid": "The order total could not be verified. Please review your bag.",
  "variant-data-invalid": "A product option could not be verified.",
  "checkout-failed": "The order could not be placed. Please try again.",
};

type SearchParams = Record<string, string | string[] | undefined>;

export default function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <main className="checkout-page section-shell">
      <Suspense fallback={<p className="storefront-loading">Preparing checkout…</p>}>
        <CheckoutContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CheckoutContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [user, market, params] = await Promise.all([
    requireUser(),
    getRequestMarketContext(),
    searchParams,
  ]);
  const [addresses, cartQuoteResult] = await Promise.all([
    getCustomerAddressesForMarket(user.id, market.code),
    getCheckoutCartQuote(user.id, market).then(
      (quote) => ({ quote, error: null }),
      (error: unknown) => ({ quote: null, error }),
    ),
  ]);
  const hasExplicitAddressSelection = params.addressId !== undefined;
  const selectedAddressId =
    typeof params.addressId === "string" ? params.addressId : null;
  const address = resolveCheckoutAddressSelection(
    addresses,
    selectedAddressId,
    hasExplicitAddressSelection,
  );
  const notice =
    typeof params.notice === "string" ? notices[params.notice] : undefined;

  if (!cartQuoteResult.quote) {
    const error = cartQuoteResult.error;
    if (!(error instanceof CheckoutDataError)) {
      throw error;
    }

    return (
      <>
        <header className="shop-page-heading">
          <p className="eyebrow">Checkout · {market.name}</p>
          <h1>Review your order</h1>
        </header>
        <p className="storefront-notice" role="status">
          {notices[error.code] ?? "Review your bag before checking out."}
        </p>
        <Link className="button button--dark" href="/cart">
          Return to your bag
        </Link>
      </>
    );
  }

  const cart = cartQuoteResult.quote;
  const shipping = address
    ? await getCheckoutShippingQuote(market.code, {
        region: address.region ?? "",
        district: address.district,
        municipality: address.municipality,
      })
    : null;
  const totals = shipping?.available
    ? calculateCheckoutTotals(
        cart.lines.map((line) => ({
          regularUnitPriceMinor: line.regularUnitPriceMinor,
          unitPriceMinor: line.unitPriceMinor,
          quantity: line.quantity,
        })),
        shipping.feeAmountMinor,
      )
    : null;

  await io();
  const idempotencyKey = randomUUID();

  return (
    <>
      <header className="shop-page-heading">
        <p className="eyebrow">Checkout · {market.name} · {market.currency}</p>
        <h1>Review your order</h1>
        <p>Prices, delivery availability, and stock are verified again when you place the order.</p>
      </header>
      {notice ? (
        <p className="storefront-notice" role="status">
          {notice}
        </p>
      ) : null}
      <div className="checkout-grid">
        <section className="checkout-panel">
          <h2>Delivery address</h2>
          {addresses.length === 0 ? (
            <div className="catalog-empty">
              <p>Add a Nepal delivery address before continuing.</p>
              <Link
                className="button button--dark"
                href="/account/addresses?returnTo=checkout"
              >
                Add delivery address
              </Link>
            </div>
          ) : (
            <>
              <form action="/checkout" className="checkout-address-select" method="get">
                <label className="catalog-field">
                  Saved address
                  <select
                    defaultValue={address?.id ?? ""}
                    name="addressId"
                    required
                  >
                    <option disabled value="">
                      Select a delivery address
                    </option>
                    {addresses.map((savedAddress) => (
                      <option key={savedAddress.id} value={savedAddress.id}>
                        {savedAddress.fullName} · {savedAddress.city} ·{" "}
                        {savedAddress.region}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="button button--dark" type="submit">
                  Review delivery
                </button>
              </form>
              <p>
                <Link
                  href={
                    address
                      ? `/account/addresses?returnTo=checkout&addressId=${encodeURIComponent(address.id)}`
                      : "/account/addresses?returnTo=checkout"
                  }
                >
                  Add or edit a delivery address
                </Link>
              </p>
            </>
          )}
          {address ? (
            <address className="checkout-delivery-address">
              <strong>{address.fullName}</strong>
              <span>{address.phone}</span>
              <span>
                {address.line1}
                {address.line2 ? `, ${address.line2}` : ""}
              </span>
              <span>
                {[
                  address.municipality || address.city,
                  address.district,
                  address.region,
                  address.wardNumber ? `Ward ${address.wardNumber}` : null,
                  address.postalCode,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </span>
              {address.deliveryInstructions ? (
                <span>Instructions: {address.deliveryInstructions}</span>
              ) : null}
            </address>
          ) : null}
          <div className="checkout-shipping-status" role="status">
            {!address ? (
              <p>Select an address to check delivery availability.</p>
            ) : shipping?.available ? (
              <>
                <strong>Delivery available: {shipping.zone.name}</strong>
                <span>
                  Delivery fee:{" "}
                  {formatMinorUnits(shipping.feeAmountMinor, market.code)}
                </span>
              </>
            ) : shipping?.reason === "unavailable" ? (
              <p>
                Delivery is not available for this configured area. Choose
                another address or contact BabyCove before placing the order.
              </p>
            ) : (
              <p>
                Delivery coverage and fee have not been configured for this
                area. We cannot confirm delivery yet.
              </p>
            )}
          </div>
        </section>

        <aside aria-label="Order summary" className="checkout-panel checkout-summary">
          <h2>Order summary</h2>
          <ul className="checkout-lines">
            {cart.lines.map((line) => (
              <li key={line.cartItemId}>
                <span>
                  {line.productName}
                  {line.variantName ? ` · ${line.variantName}` : ""} ×{" "}
                  {line.quantity}
                  <small>SKU: {line.variantSku ?? line.productSku}</small>
                </span>
                <strong>
                  {formatMinorUnits(line.lineTotalMinor, market.code)}
                </strong>
              </li>
            ))}
          </ul>
          <dl className="checkout-totals">
            {totals ? (
              <>
                <div>
                  <dt>Subtotal before discounts</dt>
                  <dd>
                    {formatMinorUnits(totals.subtotalAmountMinor, market.code)}
                  </dd>
                </div>
                <div>
                  <dt>Product discounts</dt>
                  <dd>
                    −{formatMinorUnits(totals.discountAmountMinor, market.code)}
                  </dd>
                </div>
                <div>
                  <dt>Delivery fee</dt>
                  <dd>
                    {formatMinorUnits(totals.shippingAmountMinor, market.code)}
                  </dd>
                </div>
                <div className="checkout-total">
                  <dt>Total due on delivery</dt>
                  <dd>
                    {formatMinorUnits(totals.totalAmountMinor, market.code)}
                  </dd>
                </div>
              </>
            ) : (
              <div className="checkout-total">
                <dt>Delivery fee and final total</dt>
                <dd>Unavailable until delivery is configured</dd>
              </div>
            )}
          </dl>
          <p>Payment method: Cash on Delivery. The order remains unpaid until an administrator records collection.</p>
          {totals && address ? (
            <form action={placeOrder}>
              <input name="addressId" type="hidden" value={address.id} />
              <input
                name="idempotencyKey"
                type="hidden"
                value={idempotencyKey}
              />
              <button className="button button--dark" type="submit">
                Place order
              </button>
            </form>
          ) : (
            <button className="button button--dark" disabled type="button">
              Place order
            </button>
          )}
          <p>
            <Link href="/cart">Return to your bag</Link>
          </p>
        </aside>
      </div>
      <div className="checkout-address-footer">
        <Link href="/account/addresses?returnTo=checkout">
          Manage saved addresses
        </Link>
      </div>
    </>
  );
}
