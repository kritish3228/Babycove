const completedOrderStatuses = new Set(["DELIVERED", "FULFILLED"]);

export type RatingCount = {
  rating: number;
  count: number;
};

export function getVerifiedPurchaseOrderId(
  orders: readonly {
    id: string;
    status: string;
    items: readonly { productId: string }[];
  }[],
  productId: string,
) {
  return (
    orders.find(
      (order) =>
        completedOrderStatuses.has(order.status) &&
        order.items.some((item) => item.productId === productId),
    )?.id ?? null
  );
}

export function buildReviewRatingSummary(rows: readonly RatingCount[]) {
  const counts = [0, 0, 0, 0, 0];

  for (const row of rows) {
    if (
      !Number.isSafeInteger(row.rating) ||
      row.rating < 1 ||
      row.rating > 5 ||
      !Number.isSafeInteger(row.count) ||
      row.count < 0
    ) {
      throw new Error("Review rating data is invalid.");
    }

    counts[row.rating - 1] += row.count;
  }

  const reviewCount = counts.reduce((total, count) => total + count, 0);
  const totalRating = counts.reduce(
    (total, count, index) => total + count * (index + 1),
    0,
  );

  return {
    averageRating:
      reviewCount === 0
        ? null
        : Math.round((totalRating / reviewCount) * 10) / 10,
    reviewCount,
    distribution: counts.map((count, index) => ({
      rating: index + 1,
      count,
    })),
  };
}
