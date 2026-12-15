import Image from "next/image";
import Link from "next/link";

import type { MarketCode } from "@/config/markets";
import { addWishlistProduct } from "@/modules/wishlist/actions";
import {
  getStorefrontPrice,
  type StorefrontProduct,
} from "@/modules/products/data/storefront";
import { formatMinorUnits } from "@/modules/products/pricing";

export function ProductCard({
  product,
  marketCode,
  returnTo,
}: {
  product: StorefrontProduct;
  marketCode: MarketCode;
  returnTo: string;
}) {
  const price = getStorefrontPrice(product.marketPrices, marketCode);
  const image = product.images[0];
  const href = `/products/${encodeURIComponent(product.slug)}`;

  return (
    <article className="store-product-card">
      <Link aria-label={`View ${product.name}`} className="store-product-card__link" href={href}>
        <div className="store-product-card__image">
          {image ? (
            <Image
              alt={image.altText}
              className="store-product-card__photo"
              height={640}
              src={image.url}
              unoptimized
              width={640}
            />
          ) : (
            <div aria-label="No product image" className="store-product-card__placeholder">
              BabyCove
            </div>
          )}
        </div>
        <div className="store-product-card__details">
          <p className="store-product-card__category">{product.category.name}</p>
          <h2>{product.name}</h2>
          <div className="store-product-card__price">
            {price ? (
              price.saleAmountMinor !== null ? (
                <>
                  <del>{formatMinorUnits(price.regularAmountMinor, marketCode)}</del>
                  <span>{formatMinorUnits(price.saleAmountMinor, marketCode)}</span>
                </>
              ) : (
                <span>{formatMinorUnits(price.regularAmountMinor, marketCode)}</span>
              )
            ) : (
              <span>Price unavailable</span>
            )}
          </div>
          <p className={product.hasStock ? "stock-label" : "stock-label stock-label--out"}>
            {product.hasStock ? "In stock" : "Currently unavailable"}
          </p>
        </div>
      </Link>
      <form action={addWishlistProduct} className="store-product-card__wishlist">
        <input name="productId" type="hidden" value={product.id} />
        <input name="returnTo" type="hidden" value={returnTo} />
        <button type="submit">Save to wishlist</button>
      </form>
    </article>
  );
}
