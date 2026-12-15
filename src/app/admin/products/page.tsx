import type { Metadata } from "next";
import Link from "next/link";

import { AdminNotice } from "@/components/admin/admin-notice";
import { getCategories } from "@/modules/categories/data/categories";
import { formatMinorUnits, getMarketPriceForDisplay } from "@/modules/products/pricing";
import {
  getProducts,
  isProductStatus,
  type ProductSort,
} from "@/modules/products/data/products";

export const metadata: Metadata = {
  title: "Products",
  description: "Manage the BabyCove product catalogue.",
};

type SearchParams = {
  q?: string;
  categoryId?: string;
  status?: string;
  sort?: string;
  direction?: string;
  notice?: string;
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const search = await searchParams;
  const query = typeof search.q === "string" ? search.q.trim().slice(0, 120) : "";
  const categoryId =
    typeof search.categoryId === "string" ? search.categoryId : undefined;
  const status =
    typeof search.status === "string" && isProductStatus(search.status)
      ? search.status
      : undefined;
  const sort: ProductSort =
    search.sort === "name" ||
    search.sort === "price-np" ||
    search.sort === "price-in"
      ? search.sort
      : "createdAt";
  const direction = search.direction === "asc" ? "asc" : "desc";
  const [products, categories] = await Promise.all([
    getProducts({ query, categoryId, status, sort, direction }),
    getCategories(),
  ]);

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Catalogue</p>
          <h1>Products</h1>
          <p>Manage product details, pricing, availability, and stock.</p>
        </div>
        <Link className="admin-button" href="/admin/products/new">
          Add product
        </Link>
      </div>

      <AdminNotice notice={search.notice} />

      <form className="admin-filters" method="get">
        <label className="admin-field">
          Search
          <input
            defaultValue={query}
            maxLength={120}
            name="q"
            placeholder="Name, SKU, or slug"
          />
        </label>
        <label className="admin-field">
          Category
          <select defaultValue={categoryId ?? ""} name="categoryId">
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.parent ? `${category.parent.name} / ` : ""}
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-field">
          Status
          <select defaultValue={status ?? ""} name="status">
            <option value="">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="ACTIVE">Active</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </label>
        <label className="admin-field">
          Sort by
          <select defaultValue={sort} name="sort">
            <option value="createdAt">Creation date</option>
            <option value="name">Name</option>
            <option value="price-np">Nepal price (NPR)</option>
            <option value="price-in">India price (INR)</option>
          </select>
        </label>
        <label className="admin-field">
          Direction
          <select defaultValue={direction} name="direction">
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </label>
        <button className="admin-button admin-button--secondary" type="submit">
          Apply filters
        </button>
      </form>

      {products.length === 0 ? (
        <div className="admin-empty">
          <h2>No products found</h2>
          <p>Try changing your filters or add your first product.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Category</th>
                <th scope="col">Nepal</th>
                <th scope="col">India</th>
                <th scope="col">Stock</th>
                <th scope="col">Status</th>
                <th scope="col">Created</th>
                <th scope="col">Manage</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const npPrice = getMarketPriceForDisplay(
                  product.marketPrices.find((price) => price.marketCode === "NP") ?? null,
                  "NP",
                );
                const inPrice = getMarketPriceForDisplay(
                  product.marketPrices.find((price) => price.marketCode === "IN") ?? null,
                  "IN",
                );

                return (
                  <tr key={product.id}>
                    <td>
                      <Link
                        className="admin-product-name"
                        href={`/admin/products/${product.id}`}
                      >
                        {product.name}
                      </Link>
                      <span className="admin-table-subtext">
                        {product.sku} · /{product.slug}
                      </span>
                    </td>
                    <td>{product.category.name}</td>
                    <td>
                      {npPrice
                        ? formatMinorUnits(
                            npPrice.saleAmountMinor ?? npPrice.regularAmountMinor,
                            "NP",
                          )
                        : "Not set"}
                    </td>
                    <td>
                      {inPrice
                        ? formatMinorUnits(
                            inPrice.saleAmountMinor ?? inPrice.regularAmountMinor,
                            "IN",
                          )
                        : "Not set"}
                    </td>
                    <td>
                      {product.inventories
                        .map(
                          (inventory) =>
                            `${inventory.marketCode}: ${inventory.quantity - inventory.reservedQuantity}`,
                        )
                        .join(" · ") || "Not set"}
                    </td>
                    <td>
                      <span
                        className={`admin-status admin-status--${product.status.toLowerCase()}`}
                      >
                        {product.status.toLowerCase()}
                      </span>
                    </td>
                    <td>{product.createdAt.toLocaleDateString("en-NP")}</td>
                    <td>
                      <Link
                        className="admin-table-action"
                        href={`/admin/products/${product.id}/edit`}
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
