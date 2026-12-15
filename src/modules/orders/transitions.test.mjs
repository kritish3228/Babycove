import assert from "node:assert/strict";
import test from "node:test";

import {
  canTransitionOrderStatus,
  consumesOrderReservation,
  isOrderCancellation,
} from "./transitions.ts";

test("allows only the declared fulfillment transitions", () => {
  assert.equal(canTransitionOrderStatus("PENDING", "CONFIRMED"), true);
  assert.equal(canTransitionOrderStatus("CONFIRMED", "PROCESSING"), true);
  assert.equal(canTransitionOrderStatus("PROCESSING", "SHIPPED"), true);
  assert.equal(canTransitionOrderStatus("SHIPPED", "DELIVERED"), true);
  assert.equal(canTransitionOrderStatus("DELIVERED", "CANCELLED"), false);
  assert.equal(canTransitionOrderStatus("CANCELLED", "CONFIRMED"), false);
  assert.equal(canTransitionOrderStatus("FULFILLED", "CANCELLED"), false);
});

test("identifies cancellation and the inventory-consumption transition", () => {
  assert.equal(isOrderCancellation("CANCELLED"), true);
  assert.equal(consumesOrderReservation("SHIPPED"), true);
  assert.equal(consumesOrderReservation("DELIVERED"), false);
});
