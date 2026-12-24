import { z } from "zod";

export const marketCodeSchema = z.enum(["NP"]);
export const currencySchema = z.enum(["NPR"]);
export const countryCodeSchema = z.enum(["NP"]);

export type ValidatedMarketCode = z.infer<typeof marketCodeSchema>;
export type ValidatedCurrency = z.infer<typeof currencySchema>;
export type ValidatedCountryCode = z.infer<typeof countryCodeSchema>;
