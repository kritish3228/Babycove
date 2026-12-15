import { z } from "zod";

import type { MarketCode } from "@/config/markets";

const optionalText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.string().trim().max(max).nullable(),
  );

const requiredText = (max: number) =>
  z.string().trim().min(2).max(max);

const sharedAddressFields = {
  fullName: requiredText(120),
  phone: z.string().trim().min(8).max(24),
  region: requiredText(100),
  district: optionalText(100),
  municipality: optionalText(120),
  wardNumber: optionalText(10),
  line1: requiredText(200),
  line2: optionalText(200),
  city: optionalText(120),
  postalCode: optionalText(20),
  deliveryInstructions: optionalText(500),
};

const nepalAddressSchema = z
  .object({
    ...sharedAddressFields,
    district: requiredText(100),
    municipality: requiredText(120),
    wardNumber: z
      .string()
      .trim()
      .regex(/^[1-9]\d{0,2}$/, "Enter a valid ward number."),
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
      phone: `+977${nationalNumber}`,
      city: address.municipality,
    };
  });

const indiaAddressSchema = z
  .object({
    ...sharedAddressFields,
    city: requiredText(120),
    postalCode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Enter a valid six-digit Indian PIN code."),
  })
  .superRefine((address, context) => {
    const phone = address.phone.replace(/[\s-]/g, "");
    if (!/^(?:\+91)?[6-9]\d{9}$/.test(phone)) {
      context.addIssue({
        code: "custom",
        message: "Enter a valid Indian mobile number.",
        path: ["phone"],
      });
    }
  })
  .transform((address) => {
    const nationalNumber = address.phone
      .replace(/[\s-]/g, "")
      .replace(/^\+91/, "");
    return {
      ...address,
      phone: `+91${nationalNumber}`,
      municipality: address.municipality ?? address.city,
    };
  });

export function getAddressSchema(marketCode: MarketCode) {
  return marketCode === "NP" ? nepalAddressSchema : indiaAddressSchema;
}

export function parseAddressInput(
  input: unknown,
  marketCode: MarketCode,
) {
  return getAddressSchema(marketCode).safeParse(input);
}

export const addressFormReturnSchema = z.enum(["addresses", "checkout"]);

export const addressIdSchema = z.string().trim().min(1).max(128);
