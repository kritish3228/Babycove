import { DEFAULT_MARKET_CODE, markets, type MarketCode } from "@/config/markets";

export function formatMinorUnits(
  amountMinor: number,
  marketCode: MarketCode = DEFAULT_MARKET_CODE,
) {
  const market = markets[marketCode];
  const formatter = new Intl.NumberFormat(market.locale, {
    style: "currency",
    currency: market.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const wholeUnits = Math.floor(amountMinor / 100);
  const fraction = String(amountMinor % 100).padStart(2, "0");

  return formatter
    .formatToParts(wholeUnits)
    .map((part) => (part.type === "fraction" ? fraction : part.value))
    .join("");
}

/**
 * Formats an immutable historical order or payment snapshot in its originally
 * stored currency without converting values or reinterpreting minor units.
 */
export function formatHistoricalOrderAmount(
  amountMinor: number,
  currency: string,
) {
  if (currency === "NPR") {
    return formatMinorUnits(amountMinor, "NP");
  }

  const wholeUnits = Math.floor(amountMinor / 100);
  const fraction = String(Math.abs(amountMinor) % 100).padStart(2, "0");
  try {
    const formatter = new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return formatter
      .formatToParts(wholeUnits)
      .map((part) => (part.type === "fraction" ? fraction : part.value))
      .join("");
  } catch {
    return `${currency} ${wholeUnits}.${fraction}`;
  }
}

export function minorUnitsToInput(amountMinor?: number | null) {
  if (amountMinor === undefined || amountMinor === null) {
    return "";
  }

  return `${Math.floor(amountMinor / 100)}.${String(amountMinor % 100).padStart(2, "0")}`;
}

export function getMarketPriceForDisplay(
  price: {
    amountMinor: number;
    saleAmountMinor: number | null;
    currency: string;
  } | null,
  marketCode: MarketCode = DEFAULT_MARKET_CODE,
) {
  if (!price) {
    return null;
  }

  const market = markets[marketCode];

  if (price.currency !== market.currency) {
    throw new Error(`Price currency does not match the ${market.name} market.`);
  }

  return {
    currency: market.currency,
    regularAmountMinor: price.amountMinor,
    saleAmountMinor: price.saleAmountMinor,
  };
}
