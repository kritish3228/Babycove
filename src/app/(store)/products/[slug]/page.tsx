import { Suspense } from "react";
import { notFound } from "next/navigation";

import { ProductDetail } from "@/components/storefront/product-detail";
import { getRequestMarketContext } from "@/modules/markets/market-context";
import { getStorefrontProductBySlug } from "@/modules/products/data/storefront";

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="product-page section-shell">
      <Suspense fallback={<p className="storefront-loading">Loading product…</p>}>
        <ProductContent params={params} />
      </Suspense>
    </main>
  );
}

async function ProductContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, market] = await Promise.all([
    params,
    getRequestMarketContext(),
  ]);
  const product = await getStorefrontProductBySlug(slug, market.code);

  if (!product) {
    notFound();
  }

  return <ProductDetail market={market} product={product} />;
}
