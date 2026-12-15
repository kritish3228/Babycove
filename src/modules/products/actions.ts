"use server";

import { Prisma, type Currency } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { markets } from "@/config/markets";
import { requireAdmin } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import {
  parseProductForm,
  parseProductImageForm,
  parseProductVariantForm,
  productStatusSchema,
} from "@/modules/products/validation";

class ProductActionError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

async function assertMarketsConfigured(
  transaction: Prisma.TransactionClient,
  requireActive = false,
) {
  const configuredMarkets = await transaction.market.findMany({
    where: { code: { in: ["NP", "IN"] } },
    select: { code: true, currency: true, isActive: true },
  });

  for (const code of ["NP", "IN"] as const) {
    const market = configuredMarkets.find((entry) => entry.code === code);

    if (
      !market ||
      (requireActive && !market.isActive) ||
      market.currency !== markets[code].currency
    ) {
      throw new ProductActionError("markets-not-configured");
    }
  }
}

function getKnownProductError(error: unknown, duplicateCode: string) {
  if (error instanceof ProductActionError) {
    return error.code;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return duplicateCode;
    }

    if (error.code === "P2003" || error.code === "P2025") {
      return "invalid-reference";
    }
  }

  return null;
}

function redirectForProductError(
  error: unknown,
  path: string,
  duplicateCode = "duplicate",
): never {
  const code = getKnownProductError(error, duplicateCode);

  if (!code) {
    throw error;
  }

  redirect(`${path}?notice=${code}`);
}

export async function createProduct(formData: FormData) {
  await requireAdmin();

  const parsed = parseProductForm(formData);
  if (!parsed.success) {
    redirect("/admin/products/new?notice=invalid");
  }

  try {
    await getDb().$transaction(async (transaction) => {
      const category = await transaction.category.findUnique({
        where: { id: parsed.data.categoryId },
        select: {
          isActive: true,
          parent: { select: { isActive: true } },
        },
      });

      if (
        !category?.isActive ||
        (category.parent && !category.parent.isActive)
      ) {
        throw new ProductActionError("invalid-category");
      }

      await assertMarketsConfigured(
        transaction,
        parsed.data.status === "ACTIVE",
      );

      const product = await transaction.product.create({
        data: {
          sku: parsed.data.sku,
          name: parsed.data.name,
          slug: parsed.data.slug,
          shortDescription: parsed.data.shortDescription || null,
          description: parsed.data.description || null,
          brand: parsed.data.brand || null,
          categoryId: parsed.data.categoryId,
          status: parsed.data.status,
        },
      });

      const marketPrices: {
        productId: string;
        marketCode: "NP" | "IN";
        amountMinor: number;
        saleAmountMinor: number | null;
        currency: Currency;
      }[] = [
        {
          productId: product.id,
          marketCode: "NP",
          amountMinor: parsed.data.npRegularPrice,
          saleAmountMinor: parsed.data.npSalePrice,
          currency: markets.NP.currency,
        },
        {
          productId: product.id,
          marketCode: "IN",
          amountMinor: parsed.data.inRegularPrice,
          saleAmountMinor: parsed.data.inSalePrice,
          currency: markets.IN.currency,
        },
      ];

      await transaction.marketPrice.createMany({ data: marketPrices });
      await transaction.inventory.createMany({
        data: (["NP", "IN"] as const).map((marketCode) => ({
          productId: product.id,
          marketCode,
        })),
      });
    });
  } catch (error) {
    redirectForProductError(error, "/admin/products/new");
  }

  revalidatePath("/admin/products");
  revalidatePath("/");
  redirect("/admin/products?notice=product-created");
}

export async function updateProduct(productId: string, formData: FormData) {
  await requireAdmin();

  const parsed = parseProductForm(formData);
  if (!parsed.success) {
    redirect(`/admin/products/${encodeURIComponent(productId)}/edit?notice=invalid`);
  }

  try {
    await getDb().$transaction(async (transaction) => {
      const [category, currentProduct] = await Promise.all([
        transaction.category.findUnique({
          where: { id: parsed.data.categoryId },
          select: {
            isActive: true,
            parent: { select: { isActive: true } },
          },
        }),
        transaction.product.findUnique({
          where: { id: productId },
          select: { categoryId: true },
        }),
      ]);

      const isKeepingCurrentCategory =
        currentProduct?.categoryId === parsed.data.categoryId;

      if (
        !category ||
        !currentProduct ||
        (!category.isActive && !isKeepingCurrentCategory) ||
        (category.parent &&
          !category.parent.isActive &&
          !isKeepingCurrentCategory)
      ) {
        throw new ProductActionError("invalid-category");
      }

      if (
        parsed.data.status === "ACTIVE" &&
        (!category.isActive ||
          (category.parent && !category.parent.isActive))
      ) {
        throw new ProductActionError("product-not-ready");
      }

      await assertMarketsConfigured(
        transaction,
        parsed.data.status === "ACTIVE",
      );
      await transaction.product.update({
        where: { id: productId },
        data: {
          sku: parsed.data.sku,
          name: parsed.data.name,
          slug: parsed.data.slug,
          shortDescription: parsed.data.shortDescription || null,
          description: parsed.data.description || null,
          brand: parsed.data.brand || null,
          categoryId: parsed.data.categoryId,
          status: parsed.data.status,
          marketPrices: {
            upsert: [
              {
                where: {
                  productId_marketCode: { productId, marketCode: "NP" },
                },
                create: {
                  marketCode: "NP",
                  amountMinor: parsed.data.npRegularPrice,
                  saleAmountMinor: parsed.data.npSalePrice,
                  currency: markets.NP.currency,
                },
                update: {
                  amountMinor: parsed.data.npRegularPrice,
                  saleAmountMinor: parsed.data.npSalePrice,
                  currency: markets.NP.currency,
                },
              },
              {
                where: {
                  productId_marketCode: { productId, marketCode: "IN" },
                },
                create: {
                  marketCode: "IN",
                  amountMinor: parsed.data.inRegularPrice,
                  saleAmountMinor: parsed.data.inSalePrice,
                  currency: markets.IN.currency,
                },
                update: {
                  amountMinor: parsed.data.inRegularPrice,
                  saleAmountMinor: parsed.data.inSalePrice,
                  currency: markets.IN.currency,
                },
              },
            ],
          },
        },
      });
    });
  } catch (error) {
    redirectForProductError(
      error,
      `/admin/products/${encodeURIComponent(productId)}/edit`,
    );
  }

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/");
  redirect(`/admin/products/${encodeURIComponent(productId)}/edit?notice=updated`);
}

export async function updateProductStatus(
  productId: string,
  formData: FormData,
) {
  await requireAdmin();

  const status = productStatusSchema.safeParse(formData.get("status"));
  if (!status.success) {
    redirect(`/admin/products/${encodeURIComponent(productId)}?notice=invalid`);
  }

  try {
    await getDb().$transaction(async (transaction) => {
      if (status.data === "ACTIVE") {
        const product = await transaction.product.findUnique({
          where: { id: productId },
          select: {
            category: {
              select: {
                isActive: true,
                parent: { select: { isActive: true } },
              },
            },
            marketPrices: {
              select: {
                marketCode: true,
                amountMinor: true,
                saleAmountMinor: true,
                currency: true,
              },
            },
          },
        });

        if (!product) {
          throw new ProductActionError("invalid-reference");
        }

        if (
          !product.category.isActive ||
          (product.category.parent && !product.category.parent.isActive)
        ) {
          throw new ProductActionError("product-not-ready");
        }

        await assertMarketsConfigured(transaction, true);

        for (const code of ["NP", "IN"] as const) {
          const price = product.marketPrices.find(
            (entry) => entry.marketCode === code,
          );

          if (
            !price ||
            price.currency !== markets[code].currency ||
            price.amountMinor <= 0 ||
            (price.saleAmountMinor !== null &&
              (price.saleAmountMinor <= 0 ||
                price.saleAmountMinor >= price.amountMinor))
          ) {
            throw new ProductActionError("product-not-ready");
          }
        }
      }

      await transaction.product.update({
        where: { id: productId },
        data: { status: status.data },
      });
    });
  } catch (error) {
    redirectForProductError(error, `/admin/products/${encodeURIComponent(productId)}`);
  }

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/");
  redirect(`/admin/products/${encodeURIComponent(productId)}?notice=status-updated`);
}

export async function createProductImage(
  productId: string,
  formData: FormData,
) {
  await requireAdmin();

  const image = parseProductImageForm(formData);
  if (!image.success) {
    redirect(`/admin/products/${encodeURIComponent(productId)}?notice=invalid-image`);
  }

  try {
    await getDb().$transaction(async (transaction) => {
      if (image.data.isPrimary) {
        await transaction.productImage.updateMany({
          where: { productId },
          data: { isPrimary: false },
        });
      }

      await transaction.productImage.create({
        data: { ...image.data, productId },
      });
    });
  } catch (error) {
    redirectForProductError(
      error,
      `/admin/products/${encodeURIComponent(productId)}`,
      "image-order-exists",
    );
  }

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/");
  redirect(`/admin/products/${encodeURIComponent(productId)}?notice=image-added`);
}

export async function updateProductImage(
  productId: string,
  imageId: string,
  formData: FormData,
) {
  await requireAdmin();

  const image = parseProductImageForm(formData);
  if (!image.success) {
    redirect(`/admin/products/${encodeURIComponent(productId)}?notice=invalid-image`);
  }

  try {
    await getDb().$transaction(async (transaction) => {
      if (image.data.isPrimary) {
        await transaction.productImage.updateMany({
          where: { productId, id: { not: imageId } },
          data: { isPrimary: false },
        });
      }

      await transaction.productImage.update({
        where: { id: imageId, productId },
        data: image.data,
      });
    });
  } catch (error) {
    redirectForProductError(
      error,
      `/admin/products/${encodeURIComponent(productId)}`,
      "image-order-exists",
    );
  }

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/");
  redirect(`/admin/products/${encodeURIComponent(productId)}?notice=image-updated`);
}

export async function deleteProductImage(
  productId: string,
  imageId: string,
  formData: FormData,
) {
  await requireAdmin();

  if (formData.get("confirmRemoval") !== "yes") {
    redirect(`/admin/products/${encodeURIComponent(productId)}?notice=invalid-image`);
  }

  try {
    await getDb().productImage.delete({
      where: { id: imageId, productId },
    });
  } catch (error) {
    redirectForProductError(error, `/admin/products/${encodeURIComponent(productId)}`);
  }

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/");
  redirect(`/admin/products/${encodeURIComponent(productId)}?notice=image-removed`);
}

export async function createProductVariant(
  productId: string,
  formData: FormData,
) {
  await requireAdmin();

  const variant = parseProductVariantForm(formData);
  if (!variant.success) {
    redirect(`/admin/products/${encodeURIComponent(productId)}?notice=invalid-variant`);
  }

  try {
    await getDb().$transaction(async (transaction) => {
      await assertMarketsConfigured(transaction);
      const created = await transaction.productVariant.create({
        data: {
          ...variant.data,
          productId,
        },
      });

      await transaction.inventory.createMany({
        data: (["NP", "IN"] as const).map((marketCode) => ({
          productId,
          variantId: created.id,
          marketCode,
        })),
      });
    });
  } catch (error) {
    redirectForProductError(error, `/admin/products/${encodeURIComponent(productId)}`);
  }

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/admin/products");
  redirect(`/admin/products/${encodeURIComponent(productId)}?notice=variant-added`);
}

export async function updateProductVariant(
  productId: string,
  variantId: string,
  formData: FormData,
) {
  await requireAdmin();

  const variant = parseProductVariantForm(formData);
  if (!variant.success) {
    redirect(`/admin/products/${encodeURIComponent(productId)}?notice=invalid-variant`);
  }

  try {
    await getDb().productVariant.update({
      where: { id: variantId, productId },
      data: variant.data,
    });
  } catch (error) {
    redirectForProductError(error, `/admin/products/${encodeURIComponent(productId)}`);
  }

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/admin/products");
  redirect(`/admin/products/${encodeURIComponent(productId)}?notice=variant-updated`);
}
