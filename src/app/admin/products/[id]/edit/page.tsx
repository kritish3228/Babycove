import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminNotice } from "@/components/admin/admin-notice";
import { ProductForm } from "@/components/admin/product-form";
import { getCategories } from "@/modules/categories/data/categories";
import { getProduct } from "@/modules/products/data/products";

export const metadata: Metadata = {
  title: "Edit product",
  description: "Edit a BabyCove catalogue product.",
};

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const [{ id }, { notice }] = await Promise.all([params, searchParams]);
  const [product, categories] = await Promise.all([
    getProduct(id),
    getCategories(),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Catalogue · {product.sku}</p>
          <h1>Edit product</h1>
          <p>Update catalogue details and market-specific pricing.</p>
        </div>
      </div>
      <AdminNotice notice={notice} />
      <ProductForm product={product} categories={categories} />
    </section>
  );
}
