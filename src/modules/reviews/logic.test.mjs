import assert from "node:assert/strict";
import test from "node:test";

import {
  buildReviewRatingSummary,
  getVerifiedPurchaseOrderId,
} from "./logic.ts";

test("calculates an approved-rating average and fills every rating bucket", () => {
  assert.deepEqual(
    buildReviewRatingSummary([
      { rating: 5, count: 2 },
      { rating: 3, count: 1 },
    ]),
    {
      averageRating: 4.3,
      reviewCount: 3,
      distribution: [
        { rating: 1, count: 0 },
        { rating: 2, count: 0 },
        { rating: 3, count: 1 },
        { rating: 4, count: 0 },
        { rating: 5, count: 2 },
      ],
    },
  );
});

test("returns an empty summary for products without approved reviews", () => {
  assert.deepEqual(buildReviewRatingSummary([]), {
    averageRating: null,
    reviewCount: 0,
    distribution: [
      { rating: 1, count: 0 },
      { rating: 2, count: 0 },
      { rating: 3, count: 0 },
      { rating: 4, count: 0 },
      { rating: 5, count: 0 },
    ],
  });
});

test("only delivered or legacy fulfilled orders containing the product verify a purchase", () => {
  const orders = [
    { id: "pending", status: "PENDING", items: [{ productId: "product-1" }] },
    { id: "wrong-product", status: "DELIVERED", items: [{ productId: "product-2" }] },
    { id: "verified", status: "DELIVERED", items: [{ productId: "product-1" }] },
  ];

  assert.equal(getVerifiedPurchaseOrderId(orders, "product-1"), "verified");
  assert.equal(getVerifiedPurchaseOrderId(orders, "product-3"), null);
});
