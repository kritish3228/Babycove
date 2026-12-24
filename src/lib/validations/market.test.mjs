import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_MARKET,
  DEFAULT_MARKET_CODE,
  NEPAL_COUNTRY_CODE,
  NEPAL_CURRENCY,
  NEPAL_LOCALE,
  NEPAL_TIMEZONE,
  markets,
} from "../../config/markets.ts";
import {
  countryCodeSchema,
  currencySchema,
  marketCodeSchema,
} from "./market.ts";

test("Nepal is the only configured active market", () => {
  assert.deepEqual(Object.keys(markets), ["NP"]);
  assert.equal(DEFAULT_MARKET_CODE, "NP");
  assert.equal(DEFAULT_MARKET.countryCode, "NP");
  assert.equal(NEPAL_COUNTRY_CODE, "NP");
  assert.equal(NEPAL_CURRENCY, "NPR");
  assert.equal(NEPAL_LOCALE, "en-NP");
  assert.equal(NEPAL_TIMEZONE, "Asia/Kathmandu");
  assert.equal(DEFAULT_MARKET.phonePrefix, "+977");
});

test("accepts NP/NPR and rejects India market, country, and INR currency", () => {
  assert.equal(marketCodeSchema.safeParse("NP").success, true);
  assert.equal(marketCodeSchema.safeParse("IN").success, false);
  assert.equal(marketCodeSchema.safeParse("US").success, false);

  assert.equal(currencySchema.safeParse("NPR").success, true);
  assert.equal(currencySchema.safeParse("INR").success, false);
  assert.equal(currencySchema.safeParse("USD").success, false);

  assert.equal(countryCodeSchema.safeParse("NP").success, true);
  assert.equal(countryCodeSchema.safeParse("IN").success, false);
});
