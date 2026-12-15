export type ShippingZoneMatch = {
  slug: string;
  name: string;
  region: string;
  district: string | null;
  municipality: string | null;
  feeAmountMinor: number | null;
  currency: string;
  isAvailable: boolean;
};

export type ShippingLocation = {
  region: string;
  district?: string | null;
  municipality?: string | null;
};

export function normalizeLocation(value: string | null | undefined) {
  return (value ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("en");
}

export function findMostSpecificShippingZone(
  zones: readonly ShippingZoneMatch[],
  location: ShippingLocation,
) {
  const region = normalizeLocation(location.region);
  const district = normalizeLocation(location.district);
  const municipality = normalizeLocation(location.municipality);

  return (
    zones
      .filter(
        (zone) =>
          normalizeLocation(zone.region) === region &&
          (zone.district === null ||
            normalizeLocation(zone.district) === district) &&
          (zone.municipality === null ||
            normalizeLocation(zone.municipality) === municipality),
      )
      .sort((left, right) => {
        const leftSpecificity =
          Number(left.district !== null) + Number(left.municipality !== null);
        const rightSpecificity =
          Number(right.district !== null) + Number(right.municipality !== null);

        return (
          rightSpecificity - leftSpecificity ||
          left.slug.localeCompare(right.slug)
        );
      })[0] ?? null
  );
}

export function getShippingAvailability(
  zone: ShippingZoneMatch | null,
  expectedCurrency: string,
) {
  if (!zone) {
    return { available: false as const, reason: "not-configured" as const };
  }

  if (zone.currency !== expectedCurrency) {
    throw new Error("Shipping zone currency does not match its market.");
  }

  if (
    !zone.isAvailable ||
    zone.feeAmountMinor === null ||
    !Number.isSafeInteger(zone.feeAmountMinor) ||
    zone.feeAmountMinor < 0
  ) {
    return { available: false as const, reason: "unavailable" as const, zone };
  }

  return { available: true as const, feeAmountMinor: zone.feeAmountMinor, zone };
}
