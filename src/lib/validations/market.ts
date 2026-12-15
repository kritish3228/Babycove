import { z } from "zod";

export const marketCodeSchema = z.enum(["NP", "IN"]);

export type ValidatedMarketCode = z.infer<typeof marketCodeSchema>;
