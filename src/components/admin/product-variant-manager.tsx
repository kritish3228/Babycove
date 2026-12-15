import {
  createProductVariant,
  updateProductVariant,
} from "@/modules/products/actions";
import { AdminSubmitButton } from "@/components/admin/admin-submit-button";
import type { ProductWithDetails } from "@/modules/products/data/products";
import { InventoryManager } from "@/components/admin/inventory-manager";

type ProductVariantRecord = ProductWithDetails["variants"][number];

export function ProductVariantManager({
  productId,
  variants,
}: {
  productId: string;
  variants: ProductVariantRecord[];
}) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Variants</h2>
          <p>
            Add size, color, pack size, weight, or other attributes. Each
            variant has its own SKU and market inventory.
          </p>
        </div>
      </div>

      {variants.length > 0 ? (
        <div className="admin-variant-list">
          {variants.map((variant) => (
            <article className="admin-variant-card" key={variant.id}>
              <div className="admin-variant-heading">
                <div>
                  <h3>{variant.name}</h3>
                  <span>{variant.sku}</span>
                </div>
                <span
                  className={`admin-status ${variant.isActive ? "admin-status--active" : "admin-status--draft"}`}
                >
                  {variant.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <form
                action={updateProductVariant.bind(
                  null,
                  productId,
                  variant.id,
                )}
                className="admin-form"
              >
                <div className="admin-form-grid">
                  <label className="admin-field">
                    Variant name
                    <input
                      defaultValue={variant.name}
                      maxLength={100}
                      name="name"
                      required
                    />
                  </label>
                  <label className="admin-field">
                    Variant SKU
                    <input
                      defaultValue={variant.sku}
                      maxLength={64}
                      name="sku"
                      required
                    />
                  </label>
                </div>
                <label className="admin-field">
                  Attributes (JSON object)
                  <textarea
                    defaultValue={JSON.stringify(variant.attributes, null, 2)}
                    name="attributes"
                    rows={3}
                  />
                </label>
                <label className="admin-checkbox">
                  <input
                    defaultChecked={variant.isActive}
                    name="isActive"
                    type="checkbox"
                  />
                  Variant is active
                </label>
                <AdminSubmitButton
                  className="admin-button admin-button--secondary admin-button--small"
                  pendingLabel="Saving…"
                >
                  Save variant
                </AdminSubmitButton>
              </form>
              <div className="admin-subsection">
                <h4>Variant inventory</h4>
                <InventoryManager
                  inventories={variant.inventories}
                  productId={productId}
                  variantId={variant.id}
                />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="admin-help">This product does not have any variants.</p>
      )}

      <form
        action={createProductVariant.bind(null, productId)}
        className="admin-form admin-variant-create"
      >
        <h3>Add variant</h3>
        <div className="admin-form-grid">
          <label className="admin-field">
            Variant name
            <input maxLength={100} name="name" placeholder="Small / Blue" required />
          </label>
          <label className="admin-field">
            Variant SKU
            <input maxLength={64} name="sku" required />
          </label>
        </div>
        <label className="admin-field">
          Attributes (JSON object)
          <textarea
            defaultValue={'{\n  "size": "Small",\n  "color": "Blue"\n}'}
            name="attributes"
            rows={4}
          />
        </label>
        <label className="admin-checkbox">
          <input defaultChecked name="isActive" type="checkbox" />
          Variant is active
        </label>
        <AdminSubmitButton
          className="admin-button admin-button--secondary"
          pendingLabel="Adding variant…"
        >
          Add variant
        </AdminSubmitButton>
      </form>
    </section>
  );
}
