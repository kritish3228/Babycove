import { z } from "zod";

const reviewText = z
  .string()
  .trim()
  .min(20)
  .max(3000)
  .refine(
    (value) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value),
    "Review text contains unsupported characters.",
  );

const optionalTitle = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z
    .string()
    .trim()
    .min(2)
    .max(120)
    .refine(
      (value) => !/[\u0000-\u001F\u007F]/.test(value),
      "Review title contains unsupported characters.",
    )
    .nullable(),
);

export const reviewIdSchema = z.string().trim().min(1).max(128);
export const productIdSchema = z.string().trim().min(1).max(128);
export const reviewReportIdSchema = z.string().trim().min(1).max(128);

export const reviewFormSchema = z.object({
  rating: z.enum(["1", "2", "3", "4", "5"]).transform(Number),
  title: optionalTitle,
  body: reviewText,
});

export const reviewReportFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5)
    .max(500)
    .refine(
      (value) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value),
      "Report reason contains unsupported characters.",
    ),
});

export const reviewModerationStatusSchema = z.enum(["APPROVED", "REJECTED"]);
export const reviewStatusFilterSchema = z.enum([
  "PENDING",
  "APPROVED",
  "REJECTED",
  "DELETED",
]);
export const reviewReportResolutionSchema = z.enum(["RESOLVED", "DISMISSED"]);
export const reviewReturnToSchema = z.enum(["account", "product"]);

export function parseReviewForm(formData: FormData) {
  return reviewFormSchema.safeParse({
    rating: formData.get("rating"),
    title: formData.get("title"),
    body: formData.get("body"),
  });
}

export function parseReviewReportForm(formData: FormData) {
  return reviewReportFormSchema.safeParse({
    reason: formData.get("reason"),
  });
}
