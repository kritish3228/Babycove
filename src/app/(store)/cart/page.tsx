import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { removeCartItem, updateCartItem } from "@/modules/cart/actions";
import { getCartSnapshot } from "@/modules/cart/data/cart";
import { getCurrentSession } from "@/lib/auth-guard";
import { formatMinorUnits } from "@/modules/products/pricing";
import { getRequestMarketContext } from "@/modules/markets/market-context";

type SearchParams = Record<string, string | string[] | undefined>;

const notices: Record<string, string> = {
  added: "Added to your bag.",
  updated: "Bag quantity updated.",
  removed: "Item removed from your bag.",
  "invalid-item": "That cart request was invalid.",
  "product-unavailable": "This product is no longer available.",
  "variant-required": "Choose a product option before adding it.",
  "invalid-variant": "That product option is unavailable.",
  "price-unavailable": "Pricing is not currently available in NPR.",
  "out-of-stock": "This product is out of stock.",
  "insufficient-stock": "The requested quantity is not currently available.",
  "cart-conflict": "Your bag changed at the same time. Please try again.",
  "item-unavailable": "That cart item is no longer available.",
  "cart-not-found": "Your bag could not be found.",
};

export default function CartPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <main className="cart-page section-shell">
      <Suspense fallback={<p className="storefront-loading">Loading your bag…</p>}>
        <CartContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CartContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [rawParams, market] = await Promise.all([
    searchParams,
    getRequestMarketContext(),
  ]);
  const cart = await getCartSnapshot(market);
  const notice =
    typeof rawParams.notice === "string" ? notices[rawParams.notice] : undefined;

  return (
    <>
      <header className="shop-page-heading">
        <p className="eyebrow">Your BabyCove bag</p>
        <h1>Your bag</h1>
        <p>
          Prices in NPR (Rs.) · Nepal delivery. Stock is reserved only after
          you place an eligible order.
        </p>
      </header>

      {notice ? (
        <p className="storefront-notice" role="status">
          {notice}
        </p>
      ) : null}

      {cart.lines.length === 0 ? (
        <section className="catalog-empty">
          <h2>Your bag is empty</h2>
          <p>Browse the collection and add something thoughtful.</p>
          <Link className="button button--dark" href="/shop">
            Browse products
          </Link>
        </section>
      ) : (
        <div className="cart-layout">
          <div className="cart-lines">
            {cart.lines.map((line) => (
              <article className="cart-line" key={line.id}>
                <Link
                  aria-label={`View ${line.name}`}
                  className="cart-line__image"
                  href={`/products/${encodeURIComponent(line.slug)}`}
                >
                  {line.image ? (
                    <Image
                      alt={line.image.altText}
                      height={240}
                      src={line.image.url}
                      unoptimized
                      width={240}
                    />
                  ) : (
                    <span aria-hidden="true">BabyCove</span>
                  )}
                </Link>
                <div className="cart-line__details">
                  <Link href={`/products/${encodeURIComponent(line.slug)}`}>
                    <h2>{line.name}</h2>
                  </Link>
                  {line.variantName ? <p>{line.variantName}</p> : null}
                  <p className="cart-line__sku">SKU: {line.sku}</p>
                  {line.unitPriceMinor !== null ? (
                    <p className="cart-line__price">
                      {formatMinorUnits(line.unitPriceMinor, market.code)} each
                    </p>
                  ) : null}
                  {!line.canPurchase && line.issue ? (
                    <p className="cart-line__issue" role="status">
                      {line.issue}
                    </p>
                  ) : null}
                  <div className="cart-line__actions">
                    <form action={updateCartItem} className="cart-quantity-form">
                      <input name="itemId" type="hidden" value={line.id} />
                      <label>
                        Quantity
                        <input
                          defaultValue={line.quantity}
                          max={999}
                          min={1}
                          name="quantity"
                          required
                          type="number"
                        />
                      </label>
                      <button type="submit">Update</button>
                    </form>
                    <form action={removeCartItem}>
                      <input name="itemId" type="hidden" value={line.id} />
                      <button className="text-button" type="submit">
                        Remove
                      </button>
                    </form>
                  </div>
                </div>
                <strong className="cart-line__subtotal">
                  {line.canPurchase
                    ? formatMinorUnits(line.lineSubtotalMinor, market.code)
                    : "Unavailable"}
                </strong>
              </article>
            ))}
          </div>

          <aside aria-label="Bag summary" className="cart-summary">
            <h2>Summary</h2>
            <div>
              <span>Items</span>
              <span>{cart.itemCount}</span>
            </div>
            <div className="cart-summary__total">
              <span>Estimated subtotal</span>
              <strong>{formatMinorUnits(cart.subtotalMinor, market.code)}</strong>
            </div>
            <p>
              Unavailable items are excluded. Prices and stock are checked
              again when you update your bag.
            </p>
            <CheckoutLink />
          </aside>
        </div>
      )}
    </>
  );
}

async function CheckoutLink() {
  const session = await getCurrentSession();

  return session ? (
    <Link className="button button--dark" href="/checkout">
      Continue to checkout
    </Link>
  ) : (
    <Link className="button button--dark" href="/login">
      Sign in to checkout
    </Link>
  );
}
