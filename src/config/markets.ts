export type MarketShippingConfiguration = {
  status: "not-configured";
};

export type MarketPaymentConfiguration = {
  status: "not-configured";
};

export type MarketConfiguration = {
  countryCode: "NP";
  currency: "NPR";
  currencySymbol: "Rs.";
  locale: "en-NP";
  timezone: "Asia/Kathmandu";
  phonePrefix: "+977";
  name: "Nepal";
  shipping: MarketShippingConfiguration;
  payments: MarketPaymentConfiguration;
};

export const markets = {
  NP: {
    countryCode: "NP",
    currency: "NPR",
    currencySymbol: "Rs.",
    locale: "en-NP",
    timezone: "Asia/Kathmandu",
    phonePrefix: "+977",
    name: "Nepal",
    shipping: { status: "not-configured" },
    payments: { status: "not-configured" },
  },
} as const satisfies Record<"NP", MarketConfiguration>;

export type MarketCode = keyof typeof markets;

export const DEFAULT_MARKET_CODE: MarketCode = "NP";
export const DEFAULT_MARKET = markets.NP;
export const NEPAL_COUNTRY_CODE = DEFAULT_MARKET.countryCode;
export const NEPAL_CURRENCY = DEFAULT_MARKET.currency;
export const NEPAL_LOCALE = DEFAULT_MARKET.locale;
export const NEPAL_TIMEZONE = DEFAULT_MARKET.timezone;
