import { z } from "zod";

import { marketCodeSchema } from "../../lib/validations/market.ts";

const locationText = z.string().trim().min(2).max(120);

const feeSchema = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/, "Enter a valid delivery fee.")
  .transform((value) => {
    const [whole, fraction = ""] = value.split(".");
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  })
  .pipe(z.number().int().min(0).max(2_147_483_647));

const optionalFeeSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z.union([z.null(), feeSchema]),
);

const shippingZoneSchema = z
  .object({
    marketCode: marketCodeSchema.default("NP"),
    name: z.string().trim().min(2).max(120),
    region: locationText,
    district: z.string().trim().max(120),
    municipality: z.string().trim().max(120),
    feeAmountMinor: optionalFeeSchema,
    isAvailable: z.enum(["true", "false"]).transform((value) => value === "true"),
  })
  .superRefine((zone, context) => {
    if (zone.isAvailable && zone.feeAmountMinor === null) {
      context.addIssue({
        code: "custom",
        message: "Set a delivery fee before making a zone available.",
        path: ["feeAmountMinor"],
      });
    }

    if (zone.municipality && !zone.district) {
      context.addIssue({
        code: "custom",
        message: "A municipality-specific zone must include its district.",
        path: ["district"],
      });
    }
  });

export function parseShippingZoneForm(formData: FormData) {
  const rawMarketCode = formData.get("marketCode");
  return shippingZoneSchema.safeParse({
    marketCode:
      rawMarketCode === null || rawMarketCode === "" ? undefined : rawMarketCode,
    name: formData.get("name"),
    region: formData.get("region"),
    district: formData.get("district") ?? "",
    municipality: formData.get("municipality") ?? "",
    feeAmountMinor: formData.get("feeAmountMinor") ?? "",
    isAvailable: formData.get("isAvailable") === "on" ? "true" : "false",
  });
}
