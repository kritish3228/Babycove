import {
  createProductImage,
  deleteProductImage,
  updateProductImage,
} from "@/modules/products/actions";
import { AdminSubmitButton } from "@/components/admin/admin-submit-button";
import type { ProductWithDetails } from "@/modules/products/data/products";

type ProductImageRecord = ProductWithDetails["images"][number];

export function ProductImageManager({
  productId,
  images,
}: {
  productId: string;
  images: ProductImageRecord[];
}) {
  const nextSortOrder =
    images.reduce((highest, image) => Math.max(highest, image.sortOrder), -1) +
    1;

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Product images</h2>
          <p>Manage remote image URLs. Storage credentials are not required.</p>
        </div>
      </div>

      {images.length > 0 ? (
        <div className="admin-image-list">
          {images.map((image) => (
            <article className="admin-image-card" key={image.id}>
              <form
                action={updateProductImage.bind(null, productId, image.id)}
                className="admin-form"
              >
                <input name="confirmRemoval" type="hidden" value="yes" />
                <label className="admin-field">
                  Image URL
                  <input
                    defaultValue={image.url}
                    maxLength={2048}
                    name="url"
                    required
                    type="url"
                  />
                </label>
                <div className="admin-image-fields">
                  <label className="admin-field">
                    Alt text
                    <input
                      defaultValue={image.altText}
                      maxLength={240}
                      name="altText"
                      required
                    />
                  </label>
                  <label className="admin-field">
                    Display order
                    <input
                      defaultValue={image.sortOrder}
                      max="999"
                      min="0"
                      name="sortOrder"
                      required
                      type="number"
                    />
                  </label>
                </div>
                <label className="admin-checkbox">
                  <input
                    defaultChecked={image.isPrimary}
                    name="isPrimary"
                    type="checkbox"
                  />
                  Primary image
                </label>
                <div className="admin-form-actions">
                  <AdminSubmitButton
                    className="admin-button admin-button--secondary admin-button--small"
                    pendingLabel="Saving…"
                  >
                    Save image
                  </AdminSubmitButton>
                  <button
                    className="admin-button admin-button--danger admin-button--small"
                    formAction={deleteProductImage.bind(null, productId, image.id)}
                    type="submit"
                  >
                    Remove
                  </button>
                </div>
              </form>
            </article>
          ))}
        </div>
      ) : (
        <p className="admin-help">No images have been added to this product.</p>
      )}

      <form
        action={createProductImage.bind(null, productId)}
        className="admin-form admin-image-create"
      >
        <h3>Add image</h3>
        <label className="admin-field">
          Image URL
          <input
            maxLength={2048}
            name="url"
            placeholder="https://images.example.com/product.jpg"
            required
            type="url"
          />
        </label>
        <div className="admin-image-fields">
          <label className="admin-field">
            Alt text
            <input maxLength={240} name="altText" required />
          </label>
          <label className="admin-field">
            Display order
            <input
              defaultValue={nextSortOrder}
              max="999"
              min="0"
              name="sortOrder"
              required
              type="number"
            />
          </label>
        </div>
        <label className="admin-checkbox">
          <input
            defaultChecked={images.length === 0}
            name="isPrimary"
            type="checkbox"
          />
          Set as primary image
        </label>
        <AdminSubmitButton
          className="admin-button admin-button--secondary"
          pendingLabel="Adding image…"
        >
          Add image
        </AdminSubmitButton>
      </form>
    </section>
  );
}
