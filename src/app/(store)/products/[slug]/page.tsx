import { Suspense } from "react";
import { notFound } from "next/navigation";

import { ProductDetail } from "@/components/storefront/product-detail";
import { getCurrentSession } from "@/lib/auth-guard";
import { getRequestMarketContext } from "@/modules/markets/market-context";
import { getStorefrontProductBySlug } from "@/modules/products/data/storefront";
import { getProductReviewPage } from "@/modules/reviews/data";

type SearchParams = {
  reviewNotice?: string | string[];
  reviewsPage?: string | string[];
};

export default function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  return (
    <main className="product-page section-shell">
      <Suspense fallback={<p className="storefront-loading">Loading product…</p>}>
        <ProductContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ProductContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ slug }, search, market, session] = await Promise.all([
    params,
    searchParams,
    getRequestMarketContext(),
    getCurrentSession(),
  ]);
  const product = await getStorefrontProductBySlug(slug, market.code);

  if (!product) {
    notFound();
  }

  const requestedPage = Number.parseInt(
    typeof search.reviewsPage === "string" ? search.reviewsPage : "1",
    10,
  );
  const reviews = await getProductReviewPage(
    product.id,
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1,
    session?.user.id ?? null,
  );

  return (
    <ProductDetail
      market={market}
      product={product}
      reviewNotice={
        typeof search.reviewNotice === "string" ? search.reviewNotice : undefined
      }
      reviews={reviews}
      userId={session?.user.id ?? null}
    />
  );
}
