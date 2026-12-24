import { z } from "zod";

const optionalText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.string().trim().max(max).nullable(),
  );

const requiredText = (max: number) => z.string().trim().min(2).max(max);

const nepalCountryField = z.preprocess(
  (value) =>
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "")
      ? "NP"
      : value,
  z.literal("NP", {
    error: "Delivery is only available in Nepal (NP).",
  }),
);

export const nepalAddressSchema = z
  .object({
    countryCode: nepalCountryField.optional().default("NP"),
    fullName: requiredText(120),
    phone: z.string().trim().min(8).max(24),
    region: requiredText(100),
    district: requiredText(100),
    municipality: requiredText(120),
    wardNumber: z
      .string()
      .trim()
      .regex(/^[1-9]\d{0,2}$/, "Enter a valid ward number."),
    line1: requiredText(200),
    line2: optionalText(200),
    city: optionalText(120),
    postalCode: optionalText(20),
    deliveryInstructions: optionalText(500),
  })
  .superRefine((address, context) => {
    const phone = address.phone.replace(/[\s-]/g, "");
    if (!/^(?:\+977)?9\d{9}$/.test(phone)) {
      context.addIssue({
        code: "custom",
        message: "Enter a valid Nepal mobile number.",
        path: ["phone"],
      });
    }
  })
  .transform((address) => {
    const nationalNumber = address.phone
      .replace(/[\s-]/g, "")
      .replace(/^\+977/, "");
    return {
      ...address,
      countryCode: "NP" as const,
      phone: `+977${nationalNumber}`,
      city: address.municipality,
    };
  });

const nepalMarketCodeSchema = z.literal("NP");

export function getAddressSchema(marketCode: string = "NP") {
  const parsed = nepalMarketCodeSchema.safeParse(marketCode);
  if (!parsed.success) {
    throw new Error("Only Nepal (NP) addresses are supported.");
  }

  return nepalAddressSchema;
}

export type NepalAddressInput = z.infer<typeof nepalAddressSchema>;

export type AddressParseResult =
  | { success: true; data: NepalAddressInput }
  | { success: false; error: z.ZodError };

export function parseAddressInput(
  input: unknown,
  marketCode: string = "NP",
): AddressParseResult {
  const parsedMarket = nepalMarketCodeSchema.safeParse(marketCode);
  if (!parsedMarket.success) {
    return {
      success: false,
      error: new z.ZodError([
        {
          code: "custom",
          path: ["marketCode"],
          message: "Only Nepal (NP) addresses are supported.",
        },
      ]),
    };
  }

  return nepalAddressSchema.safeParse(input);
}

export const addressFormReturnSchema = z.enum(["addresses", "checkout"]);

export const addressIdSchema = z.string().trim().min(1).max(128);
