import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { removeWishlistItem } from "@/modules/wishlist/actions";
import { getWishlistSnapshot } from "@/modules/cart/data/cart";
import { formatMinorUnits } from "@/modules/products/pricing";
import { getStorefrontPrice } from "@/modules/products/data/storefront";
import { getRequestMarketContext } from "@/modules/markets/market-context";
import { getEffectivePriceMinor } from "@/modules/shopping/logic";

type SearchParams = Record<string, string | string[] | undefined>;

export default function WishlistPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <main className="wishlist-page section-shell">
      <Suspense fallback={<p className="storefront-loading">Loading your wishlist…</p>}>
        <WishlistContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function WishlistContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [rawParams, market] = await Promise.all([
    searchParams,
    getRequestMarketContext(),
  ]);
  const items = await getWishlistSnapshot(market.code);
  const notice =
    rawParams.notice === "saved"
      ? "Product saved to your wishlist."
      : rawParams.notice === "removed"
        ? "Product removed from your wishlist."
        : undefined;

  if (!items) {
    return (
      <section className="catalog-empty">
        <p className="eyebrow">Your BabyCove favourites</p>
        <h1>Sign in to view your wishlist</h1>
        <p>Your saved products are available when you sign in.</p>
        <Link className="button button--dark" href="/login">
          Sign in
        </Link>
      </section>
    );
  }

  return (
    <>
      <header className="shop-page-heading">
        <p className="eyebrow">Your BabyCove favourites</p>
        <h1>Wishlist</h1>
        <p>
          Saved for {market.name} · {market.currency}.
        </p>
      </header>

      {notice ? (
        <p className="storefront-notice" role="status">
          {notice}
        </p>
      ) : null}

      {items.length === 0 ? (
        <section className="catalog-empty">
          <h2>Your wishlist is empty</h2>
          <p>Save products you’d like to come back to.</p>
          <Link className="button button--dark" href="/shop">
            Browse products
          </Link>
        </section>
      ) : (
        <div className="store-product-grid wishlist-grid">
          {items.map((item) => {
            const product = item.product;
            const isAvailable =
              product.status === "ACTIVE" &&
              product.category.isActive &&
              (!product.category.parent || product.category.parent.isActive);
            const price = isAvailable
              ? getStorefrontPrice(product.marketPrices, market.code)
              : null;
            const effectivePrice = price
              ? getEffectivePriceMinor(
                  {
                    amountMinor: price.regularAmountMinor,
                    saleAmountMinor: price.saleAmountMinor,
                    currency: price.currency,
                  },
                  market.currency,
                )
              : null;

            return (
              <article className="store-product-card wishlist-card" key={item.id}>
                {isAvailable ? (
                  <Link
                    aria-label={`View ${product.name}`}
                    className="store-product-card__link"
                    href={`/products/${encodeURIComponent(product.slug)}`}
                  >
                    <div className="store-product-card__image">
                      {product.images[0] ? (
                        <Image
                          alt={product.images[0].altText}
                          className="store-product-card__photo"
                          height={640}
                          src={product.images[0].url}
                          unoptimized
                          width={640}
                        />
                      ) : (
                        <div
                          className="store-product-card__placeholder"
                          role="img"
                          aria-label="No product image"
                        >
                          BabyCove
                        </div>
                      )}
                    </div>
                    <div className="store-product-card__details">
                      <p className="store-product-card__category">
                        {product.category.name}
                      </p>
                      <h2>{product.name}</h2>
                      {price && effectivePrice !== null ? (
                        <div className="store-product-card__price">
                          {price.saleAmountMinor !== null ? (
                            <>
                              <del>
                                {formatMinorUnits(
                                  price.regularAmountMinor,
                                  market.code,
                                )}
                              </del>
                              <span>
                                {formatMinorUnits(effectivePrice, market.code)}
                              </span>
                            </>
                          ) : (
                            <span>
                              {formatMinorUnits(effectivePrice, market.code)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <p>Pricing unavailable in this market.</p>
                      )}
                    </div>
                  </Link>
                ) : (
                  <div className="wishlist-card__unavailable">
                    <p className="eyebrow">Unavailable</p>
                    <h2>{product.name}</h2>
                    <p>This product is no longer active.</p>
                  </div>
                )}
                <form action={removeWishlistItem} className="wishlist-card__remove">
                  <input
                    name="wishlistItemId"
                    type="hidden"
                    value={item.id}
                  />
                  <button className="text-button" type="submit">
                    Remove from wishlist
                  </button>
                </form>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
