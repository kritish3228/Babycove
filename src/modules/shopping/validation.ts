import { z } from "zod";

import { slugSchema } from "@/lib/validations/catalog";

const catalogPriceSchema = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/)
  .transform((value) => {
    const [whole, fraction = ""] = value.split(".");
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  })
  .pipe(z.number().int().min(0).max(2_147_483_647));

const optionalCatalogPriceSchema = z.preprocess(
  (value) => (value === "" ? undefined : value),
  catalogPriceSchema.optional(),
);

export const catalogSearchSchema = z
  .object({
    q: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() === ""
          ? undefined
          : value,
      z.string().trim().max(100).optional(),
    ),
    category: z.preprocess(
      (value) => (value === "" ? undefined : value),
      slugSchema.optional(),
    ),
    minPrice: optionalCatalogPriceSchema,
    maxPrice: optionalCatalogPriceSchema,
    availability: z.enum(["all", "in-stock", "out-of-stock"]).default("all"),
    sort: z
      .enum(["newest", "name", "price-asc", "price-desc"])
      .default("newest"),
    page: z.coerce.number().int().min(1).max(100_000).default(1),
  })
  .superRefine((filters, context) => {
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      context.addIssue({
        code: "custom",
        message: "Minimum price must not exceed maximum price.",
        path: ["minPrice"],
      });
    }
  });

export type CatalogSearch = z.infer<typeof catalogSearchSchema>;

const productIdSchema = z.string().trim().min(1).max(128);
const optionalVariantIdSchema = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? null : value,
  z.union([z.null(), productIdSchema]),
);

export const addCartItemSchema = z.object({
  productId: productIdSchema,
  variantId: optionalVariantIdSchema,
  quantity: z.string().regex(/^(?:[1-9]\d{0,2})$/).transform(Number),
});

export const updateCartItemSchema = z.object({
  itemId: productIdSchema,
  quantity: z.string().regex(/^(?:[1-9]\d{0,2})$/).transform(Number),
});

export const removeCartItemSchema = z.object({
  itemId: productIdSchema,
});

export const wishlistProductSchema = z.object({
  productId: productIdSchema,
  returnTo: z.string().max(512).optional(),
});

export const wishlistItemSchema = z.object({
  wishlistItemId: productIdSchema,
});
