import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminNotice } from "@/components/admin/admin-notice";
import { OrderDetailView } from "@/components/orders/order-detail-view";
import { NEPAL_LOCALE, NEPAL_TIMEZONE } from "@/config/markets";
import { collectCodPayment, transitionOrderStatus } from "@/modules/orders/actions";
import { getAdminOrder } from "@/modules/orders/data";
import { canTransitionOrderStatus } from "@/modules/orders/transitions";
import { orderStatusSchema } from "@/modules/orders/validation";

export const metadata: Metadata = {
  title: "Order detail",
};

type SearchParams = Record<string, string | string[] | undefined>;

export default async function AdminOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const order = await getAdminOrder(id);

  if (!order) {
    notFound();
  }

  const allowedNextStatuses = orderStatusSchema.options.filter((status) =>
    canTransitionOrderStatus(order.status, status),
  );
  const latestPayment = order.payments[order.payments.length - 1] ?? null;

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Order management</p>
          <h1>Order {order.id}</h1>
          <p>
            Customer: {order.user.name ?? "Customer"} · {order.user.email}
          </p>
        </div>
        <Link className="admin-button admin-button--secondary" href="/admin/orders">
          Back to orders
        </Link>
      </div>
      <AdminNotice notice={search.notice} />
      <div className="admin-content-grid">
        <section className="admin-panel">
          <h2>Fulfillment status</h2>
          <p>Current status: {order.status}</p>
          {allowedNextStatuses.length > 0 ? (
            <form
              action={transitionOrderStatus.bind(null, order.id)}
              className="admin-form"
            >
              <label className="admin-field">
                Move to
                <select defaultValue="" name="status" required>
                  <option disabled value="">
                    Select next status
                  </option>
                  {allowedNextStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                Optional note
                <textarea maxLength={500} name="note" rows={2} />
              </label>
              <button className="admin-button" type="submit">
                Update order status
              </button>
            </form>
          ) : (
            <p>This order has no further fulfillment transitions.</p>
          )}
        </section>
        <section className="admin-panel">
          <h2>Cash on Delivery</h2>
          {order.paymentMethod === "CASH_ON_DELIVERY" ? (
            <>
              <p>Payment status: {latestPayment?.status ?? "Not recorded"}</p>
              {latestPayment?.collectedAt ? (
                <p>
                  Collected at{" "}
                  {latestPayment.collectedAt.toLocaleString(NEPAL_LOCALE, {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: NEPAL_TIMEZONE,
                  })}
                  {latestPayment.collectedBy
                    ? ` by ${latestPayment.collectedBy.name ?? latestPayment.collectedBy.email}`
                    : ""}
                </p>
              ) : null}
              {order.status === "DELIVERED" &&
              latestPayment?.status === "PENDING" ? (
                <form action={collectCodPayment.bind(null, order.id)}>
                  <button className="admin-button" type="submit">
                    Record cash collected
                  </button>
                </form>
              ) : null}
              <p className="admin-help">
                Recording collection is available only after delivery and does
                not happen when the order is placed.
              </p>
            </>
          ) : (
            <p>No supported payment method is recorded for this order.</p>
          )}
        </section>
      </div>
      <OrderDetailView
        backHref="/admin/orders"
        order={order}
        showHeading={false}
      />
      <section className="admin-panel">
        <h2>Inventory events</h2>
        {order.inventoryAdjustments.length === 0 ? (
          <p>No inventory events were recorded for this order.</p>
        ) : (
          <ol className="admin-order-events">
            {order.inventoryAdjustments.map((event) => (
              <li key={event.id}>
                <strong>
                  {event.type}: {event.previousQuantity} → {event.newQuantity}
                  {event.previousReservedQuantity !== null &&
                  event.newReservedQuantity !== null
                    ? ` · reserved ${event.previousReservedQuantity} → ${event.newReservedQuantity}`
                    : ""}
                </strong>
                <span>
                  {event.reason} ·{" "}
                  {event.admin
                    ? event.admin.name ?? event.admin.email
                    : event.actor
                      ? event.actor.name ?? event.actor.email
                      : "System"}{" "}
                  ·{" "}
                  {event.createdAt.toLocaleString(NEPAL_LOCALE, {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: NEPAL_TIMEZONE,
                  })}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </section>
  );
}
