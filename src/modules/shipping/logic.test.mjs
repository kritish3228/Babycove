import assert from "node:assert/strict";
import test from "node:test";

import {
  findMostSpecificShippingZone,
  getShippingAvailability,
} from "./logic.ts";

const provinceZone = {
  slug: "np-bagmati",
  name: "Bagmati Province",
  region: "Bagmati",
  district: null,
  municipality: null,
  feeAmountMinor: 0,
  currency: "NPR",
  isAvailable: true,
};

test("chooses the most-specific matching zone without claiming unconfigured areas", () => {
  const districtZone = {
    ...provinceZone,
    slug: "np-bagmati-kathmandu",
    name: "Kathmandu District",
    district: "Kathmandu",
    feeAmountMinor: 500,
  };
  assert.equal(
    findMostSpecificShippingZone(
      [provinceZone, districtZone],
      { region: " bagmati ", district: "KATHMANDU", municipality: "Tokha" },
    )?.slug,
    "np-bagmati-kathmandu",
  );
  assert.equal(
    findMostSpecificShippingZone([provinceZone], {
      region: "Gandaki",
      district: "Kaski",
    }),
    null,
  );
});

test("more-specific unavailable zones override a broader available zone", () => {
  const unavailableMunicipality = {
    ...provinceZone,
    slug: "np-bagmati-kathmandu-tokha",
    district: "Kathmandu",
    municipality: "Tokha",
    feeAmountMinor: null,
    isAvailable: false,
  };
  const match = findMostSpecificShippingZone(
    [provinceZone, unavailableMunicipality],
    { region: "Bagmati", district: "Kathmandu", municipality: "Tokha" },
  );

  assert.equal(
    getShippingAvailability(match, "NPR").available,
    false,
  );
  assert.equal(getShippingAvailability(provinceZone, "NPR").available, true);
  assert.throws(() => getShippingAvailability(provinceZone, "INR"));
});

test("matches the configured Birgunj zone exactly without accepting region typos or variants", () => {
  const birgunjZone = {
    ...provinceZone,
    slug: "np-madhesh-parsa-birgunj",
    name: "Birgunj, Parsa, Madhesh",
    region: "Madhesh",
    district: "Parsa",
    municipality: "Birgunj",
    feeAmountMinor: 10000,
  };

  assert.equal(
    findMostSpecificShippingZone([birgunjZone], {
      region: "Madhesh",
      district: "Parsa",
      municipality: "Birgunj",
    })?.slug,
    birgunjZone.slug,
  );
  assert.equal(
    findMostSpecificShippingZone([birgunjZone], {
      region: "madesh",
      district: "Parsa",
      municipality: "Birgunj",
    }),
    null,
  );
  assert.equal(
    findMostSpecificShippingZone([birgunjZone], {
      region: "Madhesh Province",
      district: "Parsa",
      municipality: "Birgunj",
    }),
    null,
  );
});
