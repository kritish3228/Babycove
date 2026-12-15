import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateLineSubtotal,
  canSetCartQuantity,
  getAvailableQuantity,
  getEffectivePriceMinor,
  getVariantSelectionError,
} from "./logic.ts";

test("uses each market price in its own currency without conversion", () => {
  assert.equal(
    getEffectivePriceMinor(
      { amountMinor: 12500, saleAmountMinor: 10900, currency: "NPR" },
      "NPR",
    ),
    10900,
  );
  assert.equal(
    getEffectivePriceMinor(
      { amountMinor: 9900, saleAmountMinor: null, currency: "INR" },
      "INR",
    ),
    9900,
  );
  assert.throws(
    () =>
      getEffectivePriceMinor(
        { amountMinor: 9900, saleAmountMinor: null, currency: "INR" },
        "NPR",
      ),
    /does not match/,
  );
});

test("rejects invalid sale prices and computes line totals in minor units", () => {
  assert.throws(
    () =>
      getEffectivePriceMinor(
        { amountMinor: 1000, saleAmountMinor: 1000, currency: "NPR" },
        "NPR",
      ),
    /invalid sale price/,
  );
  assert.equal(calculateLineSubtotal(1999, 3), 5997);
});

test("available stock excludes reserved units and guards quantities", () => {
  assert.equal(getAvailableQuantity(8, 3), 5);
  assert.equal(canSetCartQuantity(5, 5), true);
  assert.equal(canSetCartQuantity(6, 5), false);
  assert.equal(canSetCartQuantity(0, 5), false);
  assert.equal(canSetCartQuantity(1000, 1000), false);
  assert.throws(() => getAvailableQuantity(2, 3), /inventory is invalid/);
});

test("requires a valid active variant when a product has variants", () => {
  assert.equal(
    getVariantSelectionError({
      hasVariants: true,
      activeVariantIds: ["variant-a"],
      selectedVariantId: null,
    }),
    "variant-required",
  );
  assert.equal(
    getVariantSelectionError({
      hasVariants: true,
      activeVariantIds: ["variant-a"],
      selectedVariantId: "variant-b",
    }),
    "invalid-variant",
  );
  assert.equal(
    getVariantSelectionError({
      hasVariants: false,
      activeVariantIds: [],
      selectedVariantId: "variant-a",
    }),
    "invalid-variant",
  );
  assert.equal(
    getVariantSelectionError({
      hasVariants: true,
      activeVariantIds: ["variant-a"],
      selectedVariantId: "variant-a",
    }),
    null,
  );
});
