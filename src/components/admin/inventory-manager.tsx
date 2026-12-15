import { markets } from "@/config/markets";
import { AdminSubmitButton } from "@/components/admin/admin-submit-button";
import {
  adjustInventory,
  updateInventoryThreshold,
} from "@/modules/products/inventory-actions";
import type { ProductWithDetails } from "@/modules/products/data/products";

type InventoryRecord =
  | ProductWithDetails["inventories"][number]
  | ProductWithDetails["variants"][number]["inventories"][number];

export function InventoryManager({
  productId,
  variantId,
  inventories,
}: {
  productId: string;
  variantId: string | null;
  inventories: InventoryRecord[];
}) {
  return (
    <div className="admin-inventory-grid">
      {(["NP", "IN"] as const).map((marketCode) => {
        const inventory = inventories.find(
          (entry) => entry.marketCode === marketCode,
        );
        const market = markets[marketCode];

        if (!inventory) {
          return (
            <section className="admin-stock-card" key={marketCode}>
              <h3>{market.name}</h3>
              <p className="admin-help">Inventory has not been configured.</p>
            </section>
          );
        }

        const available = inventory.quantity - inventory.reservedQuantity;
        const stockState =
          available === 0
            ? "out"
            : available <= inventory.lowStockThreshold
              ? "low"
              : "in";
        const stockLabel =
          stockState === "out"
            ? "Out of stock"
            : stockState === "low"
              ? "Low stock"
              : "In stock";
        const adjustAction = adjustInventory.bind(null, productId, variantId);
        const thresholdAction = updateInventoryThreshold.bind(
          null,
          productId,
          variantId,
          marketCode,
        );

        return (
          <section className="admin-stock-card" key={marketCode}>
            <div className="admin-stock-heading">
              <div>
                <h3>{market.name}</h3>
                <span>{market.currency} inventory</span>
              </div>
              <span className={`admin-stock-status admin-stock-status--${stockState}`}>
                {stockLabel}
              </span>
            </div>
            <dl className="admin-stock-summary">
              <div>
                <dt>On hand</dt>
                <dd>{inventory.quantity}</dd>
              </div>
              <div>
                <dt>Reserved</dt>
                <dd>{inventory.reservedQuantity}</dd>
              </div>
              <div>
                <dt>Available</dt>
                <dd>{available}</dd>
              </div>
            </dl>
            <p className="admin-stock-updated">
              Inventory updated {inventory.updatedAt.toLocaleString("en-NP")}
            </p>
            <form action={adjustAction} className="admin-stock-form">
              <input name="marketCode" type="hidden" value={marketCode} />
              <label className="admin-field">
                Set on-hand quantity
                <input
                  defaultValue={inventory.quantity}
                  inputMode="numeric"
                  max="999999999"
                  min="0"
                  name="newQuantity"
                  required
                  type="number"
                />
              </label>
              <label className="admin-field">
                Adjustment reason
                <input
                  maxLength={200}
                  minLength={3}
                  name="reason"
                  placeholder="Stock count, delivery, correction…"
                  required
                />
              </label>
              <AdminSubmitButton
                className="admin-button admin-button--secondary admin-button--small"
                pendingLabel="Recording…"
              >
                Record adjustment
              </AdminSubmitButton>
            </form>
            <form action={thresholdAction} className="admin-threshold-form">
              <label className="admin-field">
                Low-stock threshold
                <input
                  defaultValue={inventory.lowStockThreshold}
                  inputMode="numeric"
                  max="999999999"
                  min="0"
                  name="threshold"
                  required
                  type="number"
                />
              </label>
              <AdminSubmitButton
                ariaLabel={`Update ${market.name} low-stock threshold`}
                className="admin-text-button"
                pendingLabel="Updating…"
              >
                Update threshold
              </AdminSubmitButton>
            </form>
            {inventory.adjustments.length > 0 ? (
              <details className="admin-adjustment-history">
                <summary>Recent adjustments</summary>
                <ul>
                  {inventory.adjustments.map((adjustment) => (
                    <li key={adjustment.id}>
                      <strong>
                        {adjustment.previousQuantity} → {adjustment.newQuantity}
                      </strong>
                      <span>
                        {adjustment.reason} ·{" "}
                        {adjustment.admin
                          ? adjustment.admin.name || adjustment.admin.email
                          : "System"}{" "}
                        ·{" "}
                        {adjustment.createdAt.toLocaleString("en-NP")}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
