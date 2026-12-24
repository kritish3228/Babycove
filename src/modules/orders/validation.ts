import { z } from "zod";

export const orderStatusSchema = z.enum([
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "FULFILLED",
  "CANCELLED",
]);

export const orderStatusUpdateSchema = z.object({
  status: orderStatusSchema,
  note: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.string().trim().max(500).nullable(),
  ),
});

export const orderSearchSchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: orderStatusSchema.optional(),
  paymentStatus: z.enum(["PENDING", "SUCCEEDED", "FAILED", "REFUNDED"]).optional(),
});

export type OrderSearchFilters = z.infer<typeof orderSearchSchema>;

export const orderIdSchema = z.string().trim().min(1).max(128);
