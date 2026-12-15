import type { MarketCode } from "@/config/markets";
import { markets } from "@/config/markets";

export function formatMinorUnits(amountMinor: number, marketCode: MarketCode) {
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
  marketCode: MarketCode,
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
