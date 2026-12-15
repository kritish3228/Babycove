import type { Metadata } from "next";
import Link from "next/link";

import { AdminNotice } from "@/components/admin/admin-notice";
import { ProductForm } from "@/components/admin/product-form";
import { getCategories } from "@/modules/categories/data/categories";

export const metadata: Metadata = {
  title: "Add product",
  description: "Add a product to the BabyCove catalogue.",
};

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const [{ notice }, categories] = await Promise.all([
    searchParams,
    getCategories(),
  ]);

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Catalogue</p>
          <h1>Add product</h1>
          <p>Create product information and independent market prices.</p>
        </div>
      </div>
      <AdminNotice notice={notice} />
      {!categories.some(
        (category) =>
          category.isActive &&
          (!category.parent || category.parent.isActive),
      ) ? (
        <div className="admin-empty">
          <h2>Add a category first</h2>
          <p>Products need an active category before they can be created.</p>
          <Link className="admin-button" href="/admin/categories">
            Manage categories
          </Link>
        </div>
      ) : (
        <ProductForm product={null} categories={categories} />
      )}
    </section>
  );
}
