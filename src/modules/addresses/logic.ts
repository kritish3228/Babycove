import { NEPAL_COUNTRY_CODE, type MarketCode } from "@/config/markets";

export function getMarketCodeForCountryCode(
  countryCode: string,
): MarketCode | null {
  return countryCode === NEPAL_COUNTRY_CODE ? "NP" : null;
}
