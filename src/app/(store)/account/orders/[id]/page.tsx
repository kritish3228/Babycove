import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { OrderDetailView } from "@/components/orders/order-detail-view";
import { requireUser } from "@/lib/auth-guard";
import { getCustomerOrder } from "@/modules/orders/data";

export const metadata: Metadata = {
  title: "Order details",
};

export default function CustomerOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="account-page section-shell">
      <Suspense fallback={<p className="account-loading">Loading your order…</p>}>
        <CustomerOrderContent params={params} />
      </Suspense>
    </main>
  );
}

async function CustomerOrderContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [user, { id }] = await Promise.all([requireUser(), params]);
  const order = await getCustomerOrder(user.id, id);

  if (!order) {
    notFound();
  }

  return <OrderDetailView order={order} />;
}
