"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import {
  categoryActiveSchema,
  parseCategoryForm,
} from "@/modules/categories/validation";

function redirectForCategoryError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      redirect("/admin/categories?notice=category-duplicate");
    }

    if (error.code === "P2003" || error.code === "P2025") {
      redirect("/admin/categories?notice=invalid-category");
    }
  }

  throw error;
}

export async function createCategory(formData: FormData) {
  await requireAdmin();

  const category = parseCategoryForm(formData);
  if (!category.success) {
    redirect("/admin/categories?notice=invalid");
  }

  if (category.data.parentId) {
    const parent = await getDb().category.findUnique({
      where: { id: category.data.parentId },
      select: { parentId: true, isActive: true },
    });

    if (!parent || parent.parentId !== null || !parent.isActive) {
      redirect("/admin/categories?notice=invalid-parent");
    }
  }

  try {
    await getDb().category.create({
      data: {
        name: category.data.name,
        slug: category.data.slug,
        description: category.data.description || null,
        parentId: category.data.parentId,
      },
    });
  } catch (error) {
    redirectForCategoryError(error);
  }

  revalidatePath("/admin/categories");
  revalidatePath("/");
  revalidatePath("/admin/products/new");
  redirect("/admin/categories?notice=category-created");
}

export async function updateCategory(
  categoryId: string,
  formData: FormData,
) {
  await requireAdmin();

  const category = parseCategoryForm(formData);
  if (!category.success) {
    redirect("/admin/categories?notice=invalid");
  }

  const db = getDb();
  const current = await db.category.findUnique({
    where: { id: categoryId },
    select: {
      id: true,
      parentId: true,
      _count: { select: { children: true } },
    },
  });

  if (!current) {
    redirect("/admin/categories?notice=invalid-category");
  }

  if (category.data.parentId) {
    const parent = await db.category.findUnique({
      where: { id: category.data.parentId },
      select: { id: true, parentId: true, isActive: true },
    });

    if (
      !parent ||
      parent.id === categoryId ||
      parent.parentId !== null ||
      (!parent.isActive && parent.id !== current.parentId) ||
      current._count.children > 0
    ) {
      redirect("/admin/categories?notice=invalid-parent");
    }
  }

  try {
    await db.category.update({
      where: { id: categoryId },
      data: {
        name: category.data.name,
        slug: category.data.slug,
        description: category.data.description || null,
        parentId: category.data.parentId,
      },
    });
  } catch (error) {
    redirectForCategoryError(error);
  }

  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath("/");
  redirect("/admin/categories?notice=category-updated");
}

export async function updateCategoryStatus(
  categoryId: string,
  formData: FormData,
) {
  await requireAdmin();

  const isActive = categoryActiveSchema.safeParse(formData.get("isActive"));
  if (!isActive.success) {
    redirect("/admin/categories?notice=invalid");
  }

  const current = await getDb().category.findUnique({
    where: { id: categoryId },
    select: {
    parent: { select: { isActive: true } },
    },
  });

  if (!current) {
    redirect("/admin/categories?notice=invalid-category");
  }

  if (
    isActive.data === "true" &&
    current.parent &&
    !current.parent.isActive
  ) {
    redirect("/admin/categories?notice=invalid-parent");
  }

  try {
    await getDb().category.update({
      where: { id: categoryId },
      data: { isActive: isActive.data === "true" },
    });
  } catch (error) {
    redirectForCategoryError(error);
  }

  revalidatePath("/admin/categories");
  revalidatePath("/");
  revalidatePath("/admin/products/new");
  redirect("/admin/categories?notice=status-updated");
}
