import Image from "next/image";
import Link from "next/link";

import type { MarketCode } from "@/config/markets";
import { addCartItem } from "@/modules/cart/actions";
import {
  getAvailableQuantity,
  getEffectivePriceMinor,
} from "@/modules/shopping/logic";
import { addWishlistProduct } from "@/modules/wishlist/actions";
import {
  getStorefrontPrice,
  type StorefrontProductDetail,
} from "@/modules/products/data/storefront";
import { formatMinorUnits } from "@/modules/products/pricing";
import type { MarketContext } from "@/modules/markets/market-context";
import { ProductReviews } from "@/components/reviews/product-reviews";
import type { getProductReviewPage } from "@/modules/reviews/data";

function getVariantStock(
  variant: StorefrontProductDetail["variants"][number],
  marketCode: MarketCode,
) {
  const inventory = variant.inventories.find(
    (entry) => entry.marketCode === marketCode,
  );

  return inventory
    ? getAvailableQuantity(inventory.quantity, inventory.reservedQuantity)
    : 0;
}

function getVariantAttributes(
  attributes: StorefrontProductDetail["variants"][number]["attributes"],
): Array<[string, string]> {
  if (
    typeof attributes !== "object" ||
    attributes === null ||
    Array.isArray(attributes)
  ) {
    return [];
  }

  return Object.entries(attributes).map(([name, value]) => [
    name,
    typeof value === "string" ? value : JSON.stringify(value) ?? String(value),
  ]);
}

export function ProductDetail({
  product,
  market,
  reviews,
  userId,
  reviewNotice,
}: {
  product: StorefrontProductDetail;
  market: MarketContext;
  reviews: Awaited<ReturnType<typeof getProductReviewPage>>;
  userId: string | null;
  reviewNotice?: string;
}) {
  const price = getStorefrontPrice(product.marketPrices, market.code);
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
  const hasVariants = product._count.variants > 0;
  const activeVariants = product.variants.filter((variant) => variant.isActive);
  const baseInventory = product.inventories[0];
  const baseStock = baseInventory
    ? getAvailableQuantity(
        baseInventory.quantity,
        baseInventory.reservedQuantity,
      )
    : 0;
  const hasStock = hasVariants
    ? activeVariants.some(
        (variant) => getVariantStock(variant, market.code) > 0,
      )
    : baseStock > 0;
  const returnTo = `/products/${encodeURIComponent(product.slug)}`;

  return (
    <>
      <article className="product-detail">
      <div className="product-detail__gallery">
        {product.images.length > 0 ? (
          product.images.map((image) => (
            <figure className="product-detail__image" key={image.id}>
              <Image
                alt={image.altText}
                height={900}
                src={image.url}
                unoptimized
                width={900}
              />
            </figure>
          ))
        ) : (
          <div
            aria-label="No product image"
            className="product-detail__placeholder"
            role="img"
          >
            BabyCove
          </div>
        )}
      </div>

      <div className="product-detail__information">
        <Link
          className="product-detail__category"
          href={`/shop?category=${encodeURIComponent(product.category.slug)}`}
        >
          {product.category.name}
        </Link>
        <p className="eyebrow">{product.brand || "BabyCove collection"}</p>
        <h1>{product.name}</h1>
        <p className="product-detail__sku">SKU: {product.sku}</p>
        <a className="product-detail__rating-link" href="#reviews">
          {reviews.summary.reviewCount > 0 ? (
            <>
              <span aria-label={`${reviews.summary.averageRating} out of 5 stars`}>
                {"★".repeat(Math.round(reviews.summary.averageRating ?? 0))}
                {"☆".repeat(5 - Math.round(reviews.summary.averageRating ?? 0))}
              </span>
              <strong>{reviews.summary.averageRating?.toFixed(1)}</strong>
              <span>
                ({reviews.summary.reviewCount}{" "}
                {reviews.summary.reviewCount === 1 ? "review" : "reviews"})
              </span>
            </>
          ) : (
            <span>No reviews yet · Be the first to review</span>
          )}
        </a>

        <div aria-live="polite" className="product-detail__price">
          {price ? (
            price.saleAmountMinor !== null ? (
              <>
                <del>{formatMinorUnits(price.regularAmountMinor, market.code)}</del>
                <strong>{formatMinorUnits(price.saleAmountMinor, market.code)}</strong>
              </>
            ) : (
              <strong>{formatMinorUnits(price.regularAmountMinor, market.code)}</strong>
            )
          ) : (
            <span>Pricing is not currently available in NPR.</span>
          )}
        </div>

        {product.shortDescription ? (
          <p className="product-detail__short-description">
            {product.shortDescription}
          </p>
        ) : null}

        {product.description ? (
          <div className="product-detail__description">
            <h2>About this product</h2>
            <p>{product.description}</p>
          </div>
        ) : null}

        {hasVariants ? (
          <div className="product-detail__variants">
            <h2>Choose an option</h2>
            {activeVariants.length > 0 ? (
              <ul>
                {activeVariants.map((variant) => (
                  <li key={variant.id}>
                    <strong>{variant.name}</strong>
                    <span>SKU: {variant.sku}</span>
                    {getVariantAttributes(variant.attributes).map(
                      ([name, value]) => (
                        <span key={name}>
                          {name}: {value}
                        </span>
                      ),
                    )}
                    <span>
                      {getVariantStock(variant, market.code) > 0
                        ? `${getVariantStock(variant, market.code)} available`
                        : "Out of stock"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No options are currently available.</p>
            )}
          </div>
        ) : (
          <p className={hasStock ? "stock-label" : "stock-label stock-label--out"}>
            {hasStock ? `${baseStock} available` : "Currently out of stock"}
          </p>
        )}

        {hasStock && effectivePrice !== null ? (
          <form action={addCartItem} className="product-detail__cart-form">
            <input name="productId" type="hidden" value={product.id} />
            {hasVariants ? (
              <label className="catalog-field">
                Product option
                <select name="variantId" required>
                  <option value="">Select an option</option>
                  {activeVariants.map((variant) => {
                    const available = getVariantStock(variant, market.code);
                    return (
                      <option
                        disabled={available === 0}
                        key={variant.id}
                        value={variant.id}
                      >
                        {variant.name} · {variant.sku} ·{" "}
                        {available > 0 ? `${available} available` : "Out of stock"}
                      </option>
                    );
                  })}
                </select>
              </label>
            ) : (
              <input name="variantId" type="hidden" value="" />
            )}
            <label className="catalog-field product-detail__quantity">
              Quantity
              <input
                defaultValue={1}
                max={Math.min(999, hasVariants ? 999 : baseStock)}
                min={1}
                name="quantity"
                required
                type="number"
              />
            </label>
            <button className="button button--dark" type="submit">
              Add to bag
            </button>
          </form>
        ) : (
          <p className="storefront-notice" role="status">
            {effectivePrice === null
              ? "This product is not currently available to purchase."
              : "This product is currently unavailable."}
          </p>
        )}

        <form action={addWishlistProduct} className="product-detail__wishlist">
          <input name="productId" type="hidden" value={product.id} />
          <input name="returnTo" type="hidden" value={returnTo} />
          <button type="submit">Save to wishlist</button>
        </form>
      </div>
      </article>
      <ProductReviews
        data={reviews}
        notice={reviewNotice}
        productId={product.id}
        productSlug={product.slug}
        userId={userId}
      />
    </>
  );
}
