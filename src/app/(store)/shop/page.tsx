import Link from "next/link";
import { Suspense } from "react";

import { CatalogFilters, CatalogPagination } from "@/components/storefront/catalog-filters";
import { ProductCard } from "@/components/storefront/product-card";
import { catalogSearchSchema } from "@/modules/shopping/validation";
import {
  getStorefrontCategories,
  getStorefrontProducts,
} from "@/modules/products/data/storefront";
import { getRequestMarketContext } from "@/modules/markets/market-context";

type SearchParams = Record<string, string | string[] | undefined>;

const notices: Record<string, string> = {
  saved: "Product saved to your wishlist.",
  unavailable: "That product is no longer available.",
};

export default function ShopPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <main className="shop-page section-shell">
      <Suspense fallback={<p className="storefront-loading">Loading products…</p>}>
        <ShopCatalog searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ShopCatalog({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const rawSearchParams = await searchParams;
  const parsedFilters = catalogSearchSchema.safeParse(rawSearchParams);

  if (!parsedFilters.success) {
    return (
      <section aria-labelledby="shop-title" className="catalog-invalid">
        <p className="eyebrow">BabyCove collection</p>
        <h1 id="shop-title">Browse products</h1>
        <p role="alert">
          Some search filters are invalid. Review them or start with a clear
          search.
        </p>
        <Link className="button button--dark" href="/shop">
          Clear filters
        </Link>
      </section>
    );
  }

  const filters = parsedFilters.data;
  const [market, categories] = await Promise.all([
    getRequestMarketContext(),
    getStorefrontCategories(),
  ]);
  const result = await getStorefrontProducts(filters, market.code);
  const pageCount = Math.max(1, Math.ceil(result.total / result.pageSize));
  const notice =
    typeof rawSearchParams.notice === "string"
      ? notices[rawSearchParams.notice]
      : undefined;

  return (
    <>
      <header className="catalog-heading">
        <div>
          <p className="eyebrow">Shop BabyCove</p>
          <h1 id="shop-title">Thoughtful finds for everyday care</h1>
          <p>
            Prices and availability for {market.name} · {market.currency}.
          </p>
        </div>
        <p className="catalog-result-count" aria-live="polite">
          {result.total} {result.total === 1 ? "product" : "products"}
        </p>
      </header>

      {notice ? (
        <p className="storefront-notice" role="status">
          {notice}
        </p>
      ) : null}

      <CatalogFilters categories={categories} filters={filters} />

      {result.products.length > 0 ? (
        <div aria-label="Products" className="store-product-grid">
          {result.products.map((product) => (
            <ProductCard
              key={product.id}
              marketCode={market.code}
              product={product}
              returnTo="/shop"
            />
          ))}
        </div>
      ) : (
        <section className="catalog-empty" role="status">
          <h2>No products found</h2>
          <p>
            Try changing your search or filters, or browse all BabyCove
            products.
          </p>
          <Link className="button button--dark" href="/shop">
            Browse all products
          </Link>
        </section>
      )}

      <CatalogPagination filters={filters} pageCount={pageCount} />
    </>
  );
}
