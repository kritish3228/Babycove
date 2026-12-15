import type { Metadata } from "next";

import { AdminSubmitButton } from "@/components/admin/admin-submit-button";
import { AdminNotice } from "@/components/admin/admin-notice";
import { getCategories } from "@/modules/categories/data/categories";
import {
  createCategory,
  updateCategory,
  updateCategoryStatus,
} from "@/modules/categories/actions";

export const metadata: Metadata = {
  title: "Categories",
  description: "Manage BabyCove product categories.",
};

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const [{ notice }, categories] = await Promise.all([
    searchParams,
    getCategories(),
  ]);
  const mainCategories = categories.filter(
    (category) => category.parentId === null && category.isActive,
  );

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Catalogue</p>
          <h1>Categories</h1>
          <p>Organize products into main categories and subcategories.</p>
        </div>
      </div>

      <AdminNotice notice={notice} />

      <div className="admin-content-grid">
        <section className="admin-panel">
          <h2>Add category</h2>
          <form action={createCategory} className="admin-form">
            <label className="admin-field">
              Category name
              <input maxLength={100} name="name" required />
            </label>
            <label className="admin-field">
              Slug
              <input
                maxLength={120}
                name="slug"
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                placeholder="baby-care"
                required
              />
            </label>
            <label className="admin-field">
              Parent category
              <select defaultValue="" name="parentId">
                <option value="">Main category</option>
                {mainCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              Description
              <textarea maxLength={500} name="description" rows={3} />
            </label>
            <AdminSubmitButton pendingLabel="Adding category…">
              Add category
            </AdminSubmitButton>
          </form>
        </section>

        <section className="admin-panel admin-category-panel">
          <h2>All categories</h2>
          {categories.length === 0 ? (
            <p className="admin-help">
              No categories yet. Add one or run the idempotent seed to add the
              BabyCove starter categories.
            </p>
          ) : (
            <ul className="admin-category-list">
              {categories.map((category) => (
                <li className="admin-category-item" key={category.id}>
                  <div className="admin-category-item__content">
                    <div>
                      <strong>
                        {category.parent ? `${category.parent.name} / ` : ""}
                        {category.name}
                      </strong>
                      <span>
                        /{category.slug}
                        {category.description ? ` · ${category.description}` : ""}
                      </span>
                    </div>
                    <details className="admin-category-edit">
                      <summary>Edit category</summary>
                      <form
                        action={updateCategory.bind(null, category.id)}
                        className="admin-form"
                      >
                        <label className="admin-field">
                          Category name
                          <input
                            defaultValue={category.name}
                            maxLength={100}
                            name="name"
                            required
                          />
                        </label>
                        <label className="admin-field">
                          Slug
                          <input
                            defaultValue={category.slug}
                            maxLength={120}
                            name="slug"
                            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                            required
                          />
                        </label>
                        {category.parentId === null &&
                        categories.some(
                          (child) => child.parentId === category.id,
                        ) ? (
                          <>
                            <input name="parentId" type="hidden" value="" />
                            <p className="admin-help">
                              This main category has subcategories and cannot
                              be moved under another category.
                            </p>
                          </>
                        ) : (
                          <label className="admin-field">
                            Parent category
                            <select
                              defaultValue={category.parentId ?? ""}
                              name="parentId"
                            >
                              <option value="">Main category</option>
                              {categories
                                .filter(
                                  (parent) =>
                                    parent.parentId === null &&
                                    parent.id !== category.id &&
                                    (parent.isActive ||
                                      parent.id === category.parentId),
                                )
                                .map((parent) => (
                                  <option key={parent.id} value={parent.id}>
                                    {parent.name}
                                  </option>
                                ))}
                            </select>
                          </label>
                        )}
                        <label className="admin-field">
                          Description
                          <textarea
                            defaultValue={category.description ?? ""}
                            maxLength={500}
                            name="description"
                            rows={3}
                          />
                        </label>
                        <AdminSubmitButton
                          className="admin-button admin-button--secondary admin-button--small"
                          pendingLabel="Saving…"
                        >
                          Save category
                        </AdminSubmitButton>
                      </form>
                    </details>
                  </div>
                  <form action={updateCategoryStatus.bind(null, category.id)}>
                    <input
                      name="isActive"
                      type="hidden"
                      value={category.isActive ? "false" : "true"}
                    />
                    <button
                      className="admin-button admin-button--small admin-button--secondary"
                      type="submit"
                    >
                      {category.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </section>
  );
}
