import type { MarketCode } from "@/config/markets";
import { markets } from "@/config/markets";

export function getMarketCodeForCountryCode(countryCode: string) {
  const entry = Object.entries(markets).find(
    ([, market]) => market.countryCode === countryCode,
  );

  return entry ? (entry[0] as MarketCode) : null;
}
