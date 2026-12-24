import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateCheckoutTotals,
  getInventoryAfterFulfillment,
  getReservedQuantityAfterChange,
  resolveCheckoutAddressSelection,
} from "./logic.ts";

test("does not fall back when an explicitly selected address is missing", () => {
  const remainingAddress = { id: "remaining-address" };

  assert.equal(
    resolveCheckoutAddressSelection(
      [remainingAddress],
      "deleted-address",
      true,
    ),
    null,
  );
  assert.equal(
    resolveCheckoutAddressSelection([remainingAddress], null, false),
    remainingAddress,
  );
  assert.equal(
    resolveCheckoutAddressSelection(
      [remainingAddress, { id: "another-address" }],
      null,
      false,
    ),
    null,
  );
});

test("calculates regular subtotal, line discounts, shipping, and final total", () => {
  assert.deepEqual(
    calculateCheckoutTotals(
      [
        {
          regularUnitPriceMinor: 1200,
          unitPriceMinor: 1000,
          quantity: 2,
        },
        {
          regularUnitPriceMinor: 500,
          unitPriceMinor: 500,
          quantity: 1,
        },
      ],
      250,
    ),
    {
      subtotalAmountMinor: 2900,
      discountAmountMinor: 400,
      shippingAmountMinor: 250,
      totalAmountMinor: 2750,
    },
  );
});

test("rejects malformed or overflowing checkout totals", () => {
  assert.throws(() =>
    calculateCheckoutTotals(
      [{ regularUnitPriceMinor: 100, unitPriceMinor: 101, quantity: 1 }],
      0,
    ),
  );
  assert.throws(() => calculateCheckoutTotals([], -1));
  assert.throws(() =>
    calculateCheckoutTotals(
      [
        {
          regularUnitPriceMinor: 2_147_483_647,
          unitPriceMinor: 2_147_483_647,
          quantity: 2,
        },
      ],
      0,
    ),
  );
});

test("bounds inventory reservations and releases", () => {
  assert.equal(getReservedQuantityAfterChange(10, 4, 6, "reserve"), 10);
  assert.equal(getReservedQuantityAfterChange(10, 4, 7, "reserve"), null);
  assert.equal(getReservedQuantityAfterChange(10, 4, 4, "release"), 0);
  assert.equal(getReservedQuantityAfterChange(10, 4, 5, "release"), null);
});

test("fulfillment consumes both physical and reserved stock", () => {
  assert.deepEqual(getInventoryAfterFulfillment(8, 5, 3), {
    quantity: 5,
    reservedQuantity: 2,
  });
  assert.equal(getInventoryAfterFulfillment(8, 2, 3), null);
});
