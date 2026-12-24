import Link from "next/link";

import { NEPAL_LOCALE, NEPAL_TIMEZONE } from "@/config/markets";
import type { getCustomerOrder } from "@/modules/orders/data";
import { formatHistoricalOrderAmount } from "@/modules/products/pricing";
import { OrderItems } from "@/components/orders/order-items";

type CustomerOrder = NonNullable<Awaited<ReturnType<typeof getCustomerOrder>>>;

const orderStatusLabels: Record<string, string> = {
  PENDING: "Pending confirmation",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  FULFILLED: "Fulfilled",
  CANCELLED: "Cancelled",
};

const paymentStatusLabels: Record<string, string> = {
  PENDING: "Unpaid",
  SUCCEEDED: "Collected",
  FAILED: "Not collected",
  REFUNDED: "Refunded",
};

export function OrderDetailView({
  order,
  confirmation = false,
  backHref = "/account/orders",
  showHeading = true,
}: {
  order: CustomerOrder;
  confirmation?: boolean;
  backHref?: string;
  showHeading?: boolean;
}) {
  const payment = order.payments[order.payments.length - 1] ?? null;

  return (
    <section className="order-detail">
      {showHeading ? (
        <header className="order-page-heading">
          <div>
            <p className="eyebrow">
              {confirmation ? "Order received" : "Order details"}
            </p>
            <h1>
              {confirmation ? "Thank you for your order." : "Your order"}
            </h1>
            <p>
              Order {order.id} ·{" "}
              {new Date(order.createdAt).toLocaleString(NEPAL_LOCALE, {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: NEPAL_TIMEZONE,
              })}
            </p>
          </div>
          <span
            className={`order-status order-status--${order.status.toLowerCase()}`}
          >
            {orderStatusLabels[order.status] ?? order.status}
          </span>
        </header>
      ) : null}
      {confirmation ? (
        <p className="storefront-notice" role="status">
          Your order is recorded. Cash on Delivery remains unpaid until
          collection is confirmed.
        </p>
      ) : null}
      <div className="order-detail-grid">
        <section className="checkout-panel">
          <h2>Items</h2>
          <OrderItems currency={order.currency} items={order.items} />
        </section>
        <aside className="checkout-panel">
          <h2>Order summary</h2>
          <dl className="checkout-totals">
            <div>
              <dt>Subtotal before discounts</dt>
              <dd>
                {formatHistoricalOrderAmount(
                  order.subtotalAmountMinor,
                  order.currency,
                )}
              </dd>
            </div>
            <div>
              <dt>Discounts</dt>
              <dd>
                −
                {formatHistoricalOrderAmount(
                  order.discountAmountMinor,
                  order.currency,
                )}
              </dd>
            </div>
            <div>
              <dt>Delivery fee</dt>
              <dd>
                {formatHistoricalOrderAmount(
                  order.shippingAmountMinor,
                  order.currency,
                )}
              </dd>
            </div>
            <div className="checkout-total">
              <dt>Total</dt>
              <dd>
                {formatHistoricalOrderAmount(
                  order.totalAmountMinor,
                  order.currency,
                )}
              </dd>
            </div>
          </dl>
          <h2>Payment</h2>
          <p>
            {order.paymentMethod === "CASH_ON_DELIVERY"
              ? "Cash on Delivery"
              : "Payment method not recorded"}
          </p>
          <p>
            Status:{" "}
            {payment
              ? paymentStatusLabels[payment.status] ?? payment.status
              : "Not recorded"}
          </p>
          {payment?.collectedAt ? (
            <p>
              Collected{" "}
              {new Date(payment.collectedAt).toLocaleString(NEPAL_LOCALE, {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: NEPAL_TIMEZONE,
              })}
            </p>
          ) : null}
          <h2>Delivery</h2>
          <address className="checkout-delivery-address">
            <strong>{order.deliveryRecipientName ?? "Historical address"}</strong>
            {order.deliveryPhone ? <span>{order.deliveryPhone}</span> : null}
            {order.deliveryStreetAddress ? (
              <span>
                {order.deliveryStreetAddress}
                {order.deliveryLocality ? `, ${order.deliveryLocality}` : ""}
              </span>
            ) : null}
            <span>
              {[
                order.deliveryMunicipality ?? order.deliveryCity,
                order.deliveryDistrict,
                order.deliveryRegion,
                order.deliveryWardNumber
                  ? `Ward ${order.deliveryWardNumber}`
                  : null,
                order.deliveryPostalCode,
                order.deliveryCountryCode,
              ]
                .filter(Boolean)
                .join(", ")}
            </span>
            {order.deliveryInstructions ? (
              <span>Instructions: {order.deliveryInstructions}</span>
            ) : null}
          </address>
          {order.shippingZoneName ? (
            <p>
              Delivery area: {order.shippingZoneName}
              {order.shippingZoneCode ? ` (${order.shippingZoneCode})` : ""}
            </p>
          ) : null}
        </aside>
      </div>
      <section className="checkout-panel order-history">
        <h2>Status history</h2>
        <ol>
          {order.statusHistory.map((entry) => (
            <li key={entry.id}>
              <strong>{orderStatusLabels[entry.toStatus] ?? entry.toStatus}</strong>
              <span>
                {new Date(entry.createdAt).toLocaleString(NEPAL_LOCALE, {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: NEPAL_TIMEZONE,
                })}
                {entry.changedBy?.name ? ` · ${entry.changedBy.name}` : ""}
              </span>
              {entry.note ? <p>{entry.note}</p> : null}
            </li>
          ))}
        </ol>
      </section>
      <p className="order-back-link">
        <Link href={backHref}>
          {backHref === "/admin/orders"
            ? "Back to all orders"
            : "View all your orders"}
        </Link>
      </p>
    </section>
  );
}
