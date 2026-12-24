import assert from "node:assert/strict";
import test from "node:test";

import { parseAddressInput } from "./validation.ts";

const nepalAddress = {
  countryCode: "NP",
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

test("validates Nepal address fields and normalizes its phone number", () => {
  const result = parseAddressInput(nepalAddress, "NP");
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.countryCode, "NP");
    assert.equal(result.data.phone, "+9779841234567");
    assert.equal(result.data.city, "Kathmandu Metropolitan City");
  }
});

test("defaults omitted countryCode to NP and normalizes formatted +977 phone numbers", () => {
  const withoutCountry = { ...nepalAddress };
  delete withoutCountry.countryCode;
  const result = parseAddressInput({
    ...withoutCountry,
    phone: "+977 98-41234567",
  });
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.countryCode, "NP");
    assert.equal(result.data.phone, "+9779841234567");
  }
});

test("rejects India market codes, non-NP country codes, and Indian phone numbers", () => {
  assert.equal(parseAddressInput(nepalAddress, "IN").success, false);
  assert.equal(
    parseAddressInput({ ...nepalAddress, countryCode: "IN" }, "NP").success,
    false,
  );
  assert.equal(
    parseAddressInput({ ...nepalAddress, phone: "+919876543210" }, "NP").success,
    false,
  );
});

test("rejects incomplete Nepal delivery details", () => {
  assert.equal(
    parseAddressInput({ ...nepalAddress, wardNumber: "" }, "NP").success,
    false,
  );
  assert.equal(
    parseAddressInput({ ...nepalAddress, district: "" }, "NP").success,
    false,
  );
  assert.equal(
    parseAddressInput({ ...nepalAddress, municipality: "" }, "NP").success,
    false,
  );
});
