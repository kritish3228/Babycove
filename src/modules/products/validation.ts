import { z } from "zod";

import { skuSchema, slugSchema } from "@/lib/validations/catalog";
import { marketCodeSchema } from "@/lib/validations/market";

const requiredPriceSchema = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/, "Enter a positive price with up to 2 decimals.")
  .transform((value) => {
    const [whole, fraction = ""] = value.split(".");
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  })
  .pipe(z.number().int().positive().max(2_147_483_647));

const optionalPriceSchema = z
  .string()
  .trim()
  .transform((value) => (value === "" ? null : value))
  .pipe(z.union([z.null(), requiredPriceSchema]));

const productSchema = z
  .object({
    sku: skuSchema,
    name: z.string().trim().min(1).max(160),
    slug: slugSchema,
    shortDescription: z.string().trim().max(300),
    description: z.string().trim().max(10000),
    brand: z.string().trim().max(120),
    categoryId: z.string().trim().min(1),
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
    npRegularPrice: requiredPriceSchema,
    npSalePrice: optionalPriceSchema,
  })
  .superRefine((product, context) => {
    if (
      product.npSalePrice !== null &&
      product.npSalePrice >= product.npRegularPrice
    ) {
      context.addIssue({
        code: "custom",
        message: "Sale price must be lower than the regular NPR price.",
        path: ["npSalePrice"],
      });
    }
  });

export function parseProductForm(formData: FormData) {
  return productSchema.safeParse({
    sku: formData.get("sku"),
    name: formData.get("name"),
    slug: formData.get("slug"),
    shortDescription: formData.get("shortDescription"),
    description: formData.get("description"),
    brand: formData.get("brand"),
    categoryId: formData.get("categoryId"),
    status: formData.get("status"),
    npRegularPrice: formData.get("npRegularPrice"),
    npSalePrice: formData.get("npSalePrice"),
  });
}

const productImageSchema = z.object({
  url: z
    .string()
    .trim()
    .max(2048)
    .url()
    .refine(
      (value) => value.startsWith("https://") || value.startsWith("http://"),
      "Image URL must use HTTP or HTTPS.",
    ),
  altText: z.string().trim().min(1).max(240),
  sortOrder: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,2})$/)
    .transform(Number)
    .pipe(z.number().int().min(0).max(999)),
  isPrimary: z.boolean(),
});

export function parseProductImageForm(formData: FormData) {
  return productImageSchema.safeParse({
    url: formData.get("url"),
    altText: formData.get("altText"),
    sortOrder: formData.get("sortOrder"),
    isPrimary: formData.get("isPrimary") === "on",
  });
}

const variantAttributesSchema = z.record(
  z.string().trim().min(1).max(40),
  z.union([z.string().trim().max(100), z.number().finite(), z.boolean()]),
);

const productVariantSchema = z.object({
  name: z.string().trim().min(1).max(100),
  sku: skuSchema,
  attributes: variantAttributesSchema,
  isActive: z.boolean(),
});

export function parseProductVariantForm(formData: FormData) {
  let attributes: unknown;

  try {
    attributes = JSON.parse(String(formData.get("attributes") ?? "{}"));
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        success: false as const,
        error: "Enter variant attributes as valid JSON.",
      };
    }

    throw error;
  }

  const parsed = productVariantSchema.safeParse({
    name: formData.get("name"),
    sku: formData.get("sku"),
    attributes,
    isActive: formData.get("isActive") === "on",
  });

  return parsed.success
    ? parsed
    : { success: false as const, error: "Check the variant details and try again." };
}

export const inventoryAdjustmentSchema = z.object({
  marketCode: marketCodeSchema.default("NP"),
  newQuantity: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,8})$/)
    .transform(Number)
    .pipe(z.number().int().min(0).max(999_999_999)),
  reason: z.string().trim().min(3).max(200),
});

export const inventoryThresholdSchema = z.object({
  threshold: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,8})$/)
    .transform(Number)
    .pipe(z.number().int().min(0).max(999_999_999)),
});

export function parseInventoryThresholdForm(formData: FormData) {
  return inventoryThresholdSchema.safeParse({
    threshold: formData.get("threshold"),
  });
}

export function parseInventoryAdjustmentForm(formData: FormData) {
  const rawMarketCode = formData.get("marketCode");
  return inventoryAdjustmentSchema.safeParse({
    marketCode:
      rawMarketCode === null || rawMarketCode === "" ? undefined : rawMarketCode,
    newQuantity: formData.get("newQuantity"),
    reason: formData.get("reason"),
  });
}

export const productStatusSchema = z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]);
