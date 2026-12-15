import assert from "node:assert/strict";
import test from "node:test";

import { parseAddressInput } from "./validation.ts";

const nepalAddress = {
  fullName: "Asha Sharma",
  phone: "9841234567",
  region: "Bagmati",
  district: "Kathmandu",
  municipality: "Kathmandu Metropolitan City",
  wardNumber: "5",
  line1: "Example Street",
  line2: "",
  city: "",
  postalCode: "",
  deliveryInstructions: "",
};

const indiaAddress = {
  fullName: "Mira Rao",
  phone: "9876543210",
  region: "Karnataka",
  district: "Bengaluru Urban",
  municipality: "",
  wardNumber: "",
  line1: "Example Road",
  line2: "",
  city: "Bengaluru",
  postalCode: "560001",
  deliveryInstructions: "",
};

test("validates Nepal address fields and normalizes its phone number", () => {
  const result = parseAddressInput(nepalAddress, "NP");
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.phone, "+9779841234567");
    assert.equal(result.data.city, "Kathmandu Metropolitan City");
  }
});

test("does not apply Nepal phone validation to Indian addresses", () => {
  const result = parseAddressInput(indiaAddress, "IN");
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.phone, "+919876543210");
  }
});

test("rejects a Nepal-style phone number for India and incomplete Nepal delivery detail", () => {
  assert.equal(
    parseAddressInput({ ...indiaAddress, phone: "+9779841234567" }, "IN").success,
    false,
  );
  assert.equal(
    parseAddressInput({ ...nepalAddress, wardNumber: "" }, "NP").success,
    false,
  );
});
