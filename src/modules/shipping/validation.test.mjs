import assert from "node:assert/strict";
import test from "node:test";

import { parseShippingZoneForm } from "./validation.ts";

function makeZoneForm(overrides = {}) {
  const form = new FormData();
  const values = {
    marketCode: "NP",
    name: "Kathmandu Valley",
    region: "Bagmati",
    district: "",
    municipality: "",
    feeAmountMinor: "",
    isAvailable: "off",
    ...overrides,
  };

  for (const [key, value] of Object.entries(values)) {
    form.set(key, value);
  }
  return form;
}

test("allows an unavailable zone with an unconfigured fee", () => {
  const result = parseShippingZoneForm(makeZoneForm());

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.feeAmountMinor, null);
    assert.equal(result.data.isAvailable, false);
  }
});

test("requires explicit fee configuration before a zone can be available", () => {
  const result = parseShippingZoneForm(
    makeZoneForm({ isAvailable: "on" }),
  );

  assert.equal(result.success, false);
});

test("converts an administrator-entered decimal fee into minor units", () => {
  const result = parseShippingZoneForm(
    makeZoneForm({
      feeAmountMinor: "125.50",
      isAvailable: "on",
    }),
  );

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.feeAmountMinor, 12550);
  }
});

test("requires a district for municipality-specific zones", () => {
  const result = parseShippingZoneForm(
    makeZoneForm({ municipality: "Tokha" }),
  );

  assert.equal(result.success, false);
});

test("rejects India market code for shipping zones", () => {
  const result = parseShippingZoneForm(
    makeZoneForm({ marketCode: "IN" }),
  );

  assert.equal(result.success, false);
});
