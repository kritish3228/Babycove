export type MarketShippingConfiguration = {
  status: "not-configured";
};

export type MarketPaymentConfiguration = {
  status: "not-configured";
};

export type MarketConfiguration = {
  countryCode: string;
  currency: "NPR" | "INR";
  locale: string;
  phonePrefix: string;
  name: string;
  shipping: MarketShippingConfiguration;
  payments: MarketPaymentConfiguration;
};

export const markets = {
  NP: {
    countryCode: "NP",
    currency: "NPR",
    locale: "en-NP",
    phonePrefix: "+977",
    name: "Nepal",
    shipping: { status: "not-configured" },
    payments: { status: "not-configured" },
  },
  IN: {
    countryCode: "IN",
    currency: "INR",
    locale: "en-IN",
    phonePrefix: "+91",
    name: "India",
    shipping: { status: "not-configured" },
    payments: { status: "not-configured" },
  },
} as const satisfies Record<string, MarketConfiguration>;

export type MarketCode = keyof typeof markets;
