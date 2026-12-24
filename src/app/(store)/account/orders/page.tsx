import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { NEPAL_LOCALE, NEPAL_TIMEZONE } from "@/config/markets";
import { requireUser } from "@/lib/auth-guard";
import { getCustomerOrders } from "@/modules/orders/data";
import { formatHistoricalOrderAmount } from "@/modules/products/pricing";

export const metadata: Metadata = {
  title: "Your orders",
  description: "Review your BabyCove order history.",
};

const statusLabels: Record<string, string> = {
  PENDING: "Pending confirmation",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  FULFILLED: "Fulfilled",
  CANCELLED: "Cancelled",
};

export default function OrdersPage() {
  return (
    <main className="account-page section-shell">
      <Suspense fallback={<p className="account-loading">Loading your orders…</p>}>
        <OrdersContent />
      </Suspense>
    </main>
  );
}

async function OrdersContent() {
  const user = await requireUser();
  const orders = await getCustomerOrders(user.id);

  return (
    <section className="account-card">
      <p className="eyebrow">Your BabyCove account</p>
      <div className="order-page-heading">
        <div>
          <h1>Your orders</h1>
          <p>Order and payment statuses are shown separately.</p>
        </div>
        <Link className="text-button" href="/account">
          Back to account
        </Link>
      </div>
      {orders.length === 0 ? (
        <div className="catalog-empty">
          <h2>No orders yet</h2>
          <p>Your confirmed order history will appear here.</p>
          <Link className="button button--dark" href="/shop">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="order-list">
          {orders.map((order) => {
            const payment = order.payments[0];
            return (
              <article className="order-card" key={order.id}>
                <div>
                  <p className="eyebrow">Order {order.id}</p>
                  <h2>{statusLabels[order.status] ?? order.status}</h2>
                  <p>
                    {order.createdAt.toLocaleDateString(NEPAL_LOCALE, {
                      timeZone: NEPAL_TIMEZONE,
                    })}{" "}
                    · {order._count.items} item(s) · {order.currency}
                  </p>
                  <p>Payment: {payment?.status ?? "Not recorded"}</p>
                </div>
                <strong>
                  {formatHistoricalOrderAmount(
                    order.totalAmountMinor,
                    order.currency,
                  )}
                </strong>
                <Link
                  className="admin-table-action"
                  href={`/account/orders/${encodeURIComponent(order.id)}`}
                >
                  View order
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
