const messages: Record<string, { kind: "success" | "error"; text: string }> = {
  "product-created": { kind: "success", text: "Product created successfully." },
  "category-created": { kind: "success", text: "Category created successfully." },
  updated: { kind: "success", text: "Product details updated." },
  "category-updated": { kind: "success", text: "Category details updated." },
  "status-updated": { kind: "success", text: "Status updated." },
  "image-added": { kind: "success", text: "Image added." },
  "image-updated": { kind: "success", text: "Image details updated." },
  "image-removed": { kind: "success", text: "Image removed." },
  "variant-added": { kind: "success", text: "Variant added with inventory." },
  "variant-updated": { kind: "success", text: "Variant updated." },
  "stock-updated": { kind: "success", text: "Inventory adjustment recorded." },
  "threshold-updated": { kind: "success", text: "Low-stock threshold updated." },
  duplicate: { kind: "error", text: "That SKU or slug is already in use." },
  "category-duplicate": {
    kind: "error",
    text: "A category already uses that slug.",
  },
  invalid: { kind: "error", text: "Check the submitted fields and try again." },
  "invalid-category": { kind: "error", text: "Choose an available category." },
  "product-not-ready": {
    kind: "error",
    text: "To activate a product, select an active category and a valid NPR price.",
  },
  "invalid-parent": { kind: "error", text: "Choose an active main category." },
  "markets-not-configured": {
    kind: "error",
    text: "The Nepal (NPR) market must be seeded and active before saving products.",
  },
  "invalid-reference": {
    kind: "error",
    text: "The requested record is no longer available. Refresh and try again.",
  },
  "invalid-image": { kind: "error", text: "Check the image URL and details." },
  "invalid-variant": { kind: "error", text: "Check the variant details and try again." },
  "invalid-stock": { kind: "error", text: "Check the stock quantity and adjustment reason." },
  "inventory-not-found": { kind: "error", text: "That inventory record could not be found." },
  "below-reserved": {
    kind: "error",
    text: "Quantity cannot be lower than stock already reserved.",
  },
  "stock-conflict": {
    kind: "error",
    text: "Stock changed during this update. Refresh and try again.",
  },
  unchanged: { kind: "error", text: "Enter a different quantity to record an adjustment." },
  "image-order-exists": {
    kind: "error",
    text: "Each image must have a different display order.",
  },
  "zone-created": { kind: "success", text: "Shipping zone created." },
  "zone-updated": { kind: "success", text: "Shipping zone updated." },
  "duplicate-zone": {
    kind: "error",
    text: "A Nepal shipping zone already exists for that location scope.",
  },
  "invalid-zone": {
    kind: "error",
    text: "Check the delivery zone details and fee.",
  },
  "market-unavailable": {
    kind: "error",
    text: "The Nepal market is not active or its currency is mismatched.",
  },
  "invalid-market-or-zone": {
    kind: "error",
    text: "The shipping zone could not be found.",
  },
  "invalid-order-update": {
    kind: "error",
    text: "Choose a valid order status transition.",
  },
  "order-status-updated": {
    kind: "success",
    text: "Order status updated.",
  },
  "cod-collected": {
    kind: "success",
    text: "Cash collection recorded; payment status is now collected.",
  },
  "order-not-found": {
    kind: "error",
    text: "The order could not be found.",
  },
  "invalid-order": {
    kind: "error",
    text: "The order reference is invalid.",
  },
  "invalid-transition": {
    kind: "error",
    text: "That order status transition is not allowed.",
  },
  "order-conflict": {
    kind: "error",
    text: "Order or stock changed concurrently. Refresh and review it again.",
  },
  "reservation-not-found": {
    kind: "error",
    text: "The order's stock reservation could not be found.",
  },
  "reservation-state-invalid": {
    kind: "error",
    text: "The order's stock reservation is inconsistent; no status change was saved.",
  },
  "cod-not-collectable": {
    kind: "error",
    text: "COD collection can only be recorded for a delivered COD order.",
  },
  "payment-record-invalid": {
    kind: "error",
    text: "The order's pending payment record does not match its total.",
  },
  "payment-not-collectable": {
    kind: "error",
    text: "This payment is not in a collectable state.",
  },
  "review-approved": {
    kind: "success",
    text: "The review was approved and is now visible on its product page.",
  },
  "review-rejected": {
    kind: "success",
    text: "The review was rejected and hidden from customers.",
  },
  "report-resolved": {
    kind: "success",
    text: "The report was marked resolved.",
  },
  "report-dismissed": {
    kind: "success",
    text: "The report was dismissed.",
  },
  "review-report-not-found": {
    kind: "error",
    text: "That report was already handled or could not be found.",
  },
  "review-not-found": {
    kind: "error",
    text: "That review could not be found.",
  },
  "invalid-review": {
    kind: "error",
    text: "Check the review action and try again.",
  },
};

export function AdminNotice({
  notice,
}: {
  notice?: string | string[];
}) {
  const noticeCode = Array.isArray(notice) ? notice[0] : notice;

  if (!noticeCode || !messages[noticeCode]) {
    return null;
  }

  const message = messages[noticeCode];

  return (
    <p
      className={`admin-notice admin-notice--${message.kind}`}
      role={message.kind === "error" ? "alert" : "status"}
    >
      {message.text}
    </p>
  );
}
