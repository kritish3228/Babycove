import { z } from "zod";

import { slugSchema } from "@/lib/validations/catalog";

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500),
  slug: slugSchema,
  parentId: z
    .string()
    .trim()
    .transform((value) => (value === "" ? null : value)),
});

export function parseCategoryForm(formData: FormData) {
  return categoryFormSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    slug: formData.get("slug"),
    parentId: formData.get("parentId"),
  });
}

export const categoryActiveSchema = z.enum(["true", "false"]);
