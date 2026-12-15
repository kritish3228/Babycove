import type { Metadata } from "next";
import Link from "next/link";

import { AdminNotice } from "@/components/admin/admin-notice";
import { markets } from "@/config/markets";
import { marketCodeSchema } from "@/lib/validations/market";
import { formatMinorUnits } from "@/modules/products/pricing";
import { getAdminOrders } from "@/modules/orders/data";
import { orderSearchSchema, orderStatusSchema } from "@/modules/orders/validation";

export const metadata: Metadata = {
  title: "Orders",
  description: "Search and manage BabyCove customer orders.",
};

type SearchParams = Record<string, string | string[] | undefined>;

const statusLabels: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  FULFILLED: "Fulfilled (legacy)",
  CANCELLED: "Cancelled",
};

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const search = await searchParams;
  const parsed = orderSearchSchema.safeParse({
    q: typeof search.q === "string" ? search.q : undefined,
    status:
      typeof search.status === "string" ? search.status : undefined,
    marketCode:
      typeof search.marketCode === "string" ? search.marketCode : undefined,
    paymentStatus:
      typeof search.paymentStatus === "string"
        ? search.paymentStatus
        : undefined,
  });
  const filters = parsed.success ? parsed.data : {};
  const orders = await getAdminOrders(filters);

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Customer operations</p>
          <h1>Orders</h1>
          <p>Order fulfillment and payment collection are tracked separately.</p>
        </div>
      </div>
      <AdminNotice notice={search.notice} />
      {!parsed.success ? (
        <p className="admin-notice admin-notice--error" role="alert">
          One or more filters were invalid. Showing the unfiltered order list.
        </p>
      ) : null}
      <form className="admin-filters admin-filters--orders" method="get">
        <label className="admin-field">
          Search
          <input
            defaultValue={filters.q ?? ""}
            maxLength={120}
            name="q"
            placeholder="Order, customer, phone, or item"
          />
        </label>
        <label className="admin-field">
          Order status
          <select defaultValue={filters.status ?? ""} name="status">
            <option value="">All statuses</option>
            {orderStatusSchema.options.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-field">
          Market
          <select defaultValue={filters.marketCode ?? ""} name="marketCode">
            <option value="">All markets</option>
            {Object.entries(markets).map(([code, market]) => (
              <option key={code} value={code}>
                {market.name}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-field">
          Payment status
          <select defaultValue={filters.paymentStatus ?? ""} name="paymentStatus">
            <option value="">All payment states</option>
            <option value="PENDING">Unpaid</option>
            <option value="SUCCEEDED">Collected</option>
            <option value="FAILED">Failed</option>
            <option value="REFUNDED">Refunded</option>
          </select>
        </label>
        <button className="admin-button admin-button--secondary" type="submit">
          Apply filters
        </button>
      </form>

      {orders.length === 0 ? (
        <div className="admin-empty">
          <h2>No orders found</h2>
          <p>Change the filters or wait for a customer order.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Customer</th>
                <th scope="col">Market</th>
                <th scope="col">Total</th>
                <th scope="col">Fulfillment</th>
                <th scope="col">Payment</th>
                <th scope="col">Placed</th>
                <th scope="col">Manage</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const marketCode = marketCodeSchema.parse(order.marketCode);
                const payment = order.payments[0];
                return (
                  <tr key={order.id}>
                    <td>
                      <span className="admin-product-name">{order.id}</span>
                      <span className="admin-table-subtext">
                        {order._count.items} item(s)
                      </span>
                    </td>
                    <td>
                      {order.user.name ?? "Customer"}
                      <span className="admin-table-subtext">{order.user.email}</span>
                    </td>
                    <td>{order.market.code} · {order.market.currency}</td>
                    <td>{formatMinorUnits(order.totalAmountMinor, marketCode)}</td>
                    <td>{statusLabels[order.status] ?? order.status}</td>
                    <td>{payment?.status ?? "Not recorded"}</td>
                    <td>{order.createdAt.toLocaleDateString("en")}</td>
                    <td>
                      <Link
                        className="admin-table-action"
                        href={`/admin/orders/${encodeURIComponent(order.id)}`}
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="admin-help">Showing at most 100 matching orders.</p>
    </section>
  );
}
