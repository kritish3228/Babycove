import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminNotice } from "@/components/admin/admin-notice";
import { InventoryManager } from "@/components/admin/inventory-manager";
import { ProductImageManager } from "@/components/admin/product-image-manager";
import { ProductVariantManager } from "@/components/admin/product-variant-manager";
import { markets } from "@/config/markets";
import { updateProductStatus } from "@/modules/products/actions";
import { getProduct, getProductPriceForMarket } from "@/modules/products/data/products";
import { formatMinorUnits } from "@/modules/products/pricing";

export const metadata: Metadata = {
  title: "Product details",
  description: "Manage BabyCove product details, images, variants, and inventory.",
};

type SearchParams = {
  notice?: string;
};

export default async function AdminProductDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ id }, { notice }] = await Promise.all([params, searchParams]);
  const [product, nepalPrice, indiaPrice] = await Promise.all([
    getProduct(id),
    getProductPriceForMarket(id, "NP"),
    getProductPriceForMarket(id, "IN"),
  ]);

  if (!product) {
    notFound();
  }

  const priceRows = [
    { code: "NP" as const, price: nepalPrice },
    { code: "IN" as const, price: indiaPrice },
  ];

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">{product.sku}</p>
          <h1>{product.name}</h1>
          <p>
            {product.category.parent
              ? `${product.category.parent.name} / `
              : ""}
            {product.category.name}
            {product.brand ? ` · ${product.brand}` : ""}
          </p>
        </div>
        <div className="admin-heading-actions">
          <Link
            className="admin-button admin-button--secondary"
            href={`/admin/products/${product.id}/edit`}
          >
            Edit details
          </Link>
          <Link
            className="admin-button admin-button--secondary"
            href="/admin/products"
          >
            All products
          </Link>
        </div>
      </div>

      <AdminNotice notice={notice} />

      <div className="admin-content-grid">
        <section className="admin-panel">
          <h2>Product status</h2>
          <p>
            Current status:{" "}
            <span
              className={`admin-status admin-status--${product.status.toLowerCase()}`}
            >
              {product.status.toLowerCase()}
            </span>
          </p>
          <form
            action={updateProductStatus.bind(null, product.id)}
            className="admin-inline-form"
          >
            <label className="admin-field">
              Set status
              <select defaultValue={product.status} name="status">
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </label>
            <button
              className="admin-button admin-button--secondary"
              type="submit"
            >
              Update status
            </button>
          </form>
        </section>

        <section className="admin-panel">
          <h2>Market prices</h2>
          <div className="admin-price-list">
            {priceRows.map(({ code, price }) => {
              const market = markets[code];

              return (
                <div className="admin-price-row" key={code}>
                  <strong>
                    {market.name} · {market.currency}
                  </strong>
                  {price ? (
                    <span>
                      {price.saleAmountMinor !== null ? (
                        <>
                          <s>{formatMinorUnits(price.regularAmountMinor, code)}</s>{" "}
                          {formatMinorUnits(price.saleAmountMinor, code)}
                        </>
                      ) : (
                        formatMinorUnits(price.regularAmountMinor, code)
                      )}
                    </span>
                  ) : (
                    <span>Price not configured</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {product.shortDescription ? (
        <section className="admin-panel">
          <h2>Short description</h2>
          <p>{product.shortDescription}</p>
        </section>
      ) : null}
      {product.description ? (
        <section className="admin-panel">
          <h2>Full description</h2>
          <p className="admin-long-description">{product.description}</p>
        </section>
      ) : null}

      <ProductImageManager images={product.images} productId={product.id} />

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Product inventory</h2>
            <p>
              On-hand and reserved quantities are tracked independently for
              Nepal and India.
            </p>
          </div>
        </div>
        <InventoryManager
          inventories={product.inventories}
          productId={product.id}
          variantId={null}
        />
      </section>

      <ProductVariantManager productId={product.id} variants={product.variants} />

      <section className="admin-panel admin-timestamp-panel">
        <p>
          Created {product.createdAt.toLocaleString("en-NP")} · Updated{" "}
          {product.updatedAt.toLocaleString("en-NP")}
        </p>
      </section>
    </section>
  );
}
