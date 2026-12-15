import Link from "next/link";

import { AdminSubmitButton } from "@/components/admin/admin-submit-button";
import { markets } from "@/config/markets";
import { createProduct, updateProduct } from "@/modules/products/actions";
import { minorUnitsToInput } from "@/modules/products/pricing";
import type { ProductWithDetails } from "@/modules/products/data/products";

type ProductRecord = ProductWithDetails;
type CategoryOption = {
  id: string;
  name: string;
  parent: { name: string; isActive: boolean } | null;
  isActive: boolean;
};

export function ProductForm({
  product,
  categories,
}: {
  product: ProductRecord | null;
  categories: CategoryOption[];
}) {
  const action = product
    ? updateProduct.bind(null, product.id)
    : createProduct;
  const nepalPrice = product?.marketPrices.find(
    (price) => price.marketCode === "NP",
  );
  const indiaPrice = product?.marketPrices.find(
    (price) => price.marketCode === "IN",
  );

  return (
    <form action={action} className="admin-form">
      <section className="admin-panel">
        <h2>Product details</h2>
        <div className="admin-form-grid">
          <label className="admin-field">
            Product name
            <input
              defaultValue={product?.name}
              maxLength={160}
              name="name"
              required
            />
          </label>
          <label className="admin-field">
            SKU
            <input
              autoCapitalize="characters"
              defaultValue={product?.sku}
              maxLength={64}
              name="sku"
              required
            />
          </label>
          <label className="admin-field">
            Slug
            <input
              defaultValue={product?.slug}
              maxLength={120}
              name="slug"
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              required
            />
          </label>
          <label className="admin-field">
            Brand
            <input
              defaultValue={product?.brand ?? ""}
              maxLength={120}
              name="brand"
            />
          </label>
          <label className="admin-field">
            Category
            <select
              defaultValue={product?.categoryId ?? ""}
              name="categoryId"
              required
            >
              <option disabled value="">
                Select a category
              </option>
              {categories.map((category) => (
                <option
                  disabled={
                    (!category.isActive ||
                      (category.parent !== null &&
                        !category.parent.isActive)) &&
                    category.id !== product?.categoryId
                  }
                  key={category.id}
                  value={category.id}
                >
                  {category.parent ? `${category.parent.name} / ` : ""}
                  {category.name}
                  {!category.isActive ? " (inactive)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="admin-field">
            Status
            <select defaultValue={product?.status ?? "DRAFT"} name="status">
              <option value="DRAFT">Draft</option>
              <option value="ACTIVE">Active</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>
          <label className="admin-field admin-field--wide">
            Short description
            <textarea
              defaultValue={product?.shortDescription ?? ""}
              maxLength={300}
              name="shortDescription"
              rows={2}
            />
          </label>
          <label className="admin-field admin-field--wide">
            Full description
            <textarea
              defaultValue={product?.description ?? ""}
              maxLength={10000}
              name="description"
              rows={5}
            />
          </label>
        </div>
      </section>

      <section className="admin-panel">
        <h2>Market pricing</h2>
        <p className="admin-help">
          Enter each market price independently. Prices are stored in the
          market&apos;s own currency; no exchange rate is applied.
        </p>
        <div className="admin-market-grid">
          {(["NP", "IN"] as const).map((marketCode) => {
            const market = markets[marketCode];
            const price = marketCode === "NP" ? nepalPrice : indiaPrice;
            const regularName =
              marketCode === "NP" ? "npRegularPrice" : "inRegularPrice";
            const saleName = marketCode === "NP" ? "npSalePrice" : "inSalePrice";

            return (
              <fieldset className="admin-market-card" key={marketCode}>
                <legend>
                  {market.name} · {market.currency}
                </legend>
                <label className="admin-field">
                  Regular price ({market.currency})
                  <input
                    defaultValue={minorUnitsToInput(price?.amountMinor)}
                    inputMode="decimal"
                    name={regularName}
                    placeholder="0.00"
                    required
                  />
                </label>
                <label className="admin-field">
                  Sale price ({market.currency}, optional)
                  <input
                    defaultValue={minorUnitsToInput(price?.saleAmountMinor)}
                    inputMode="decimal"
                    name={saleName}
                    placeholder="Leave blank for no sale"
                  />
                </label>
              </fieldset>
            );
          })}
        </div>
      </section>

      <div className="admin-form-actions">
        <AdminSubmitButton
          pendingLabel={product ? "Saving product…" : "Creating product…"}
        >
          {product ? "Save product" : "Create product"}
        </AdminSubmitButton>
        <Link
          className="admin-button admin-button--secondary"
          href={product ? `/admin/products/${product.id}` : "/admin/products"}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
