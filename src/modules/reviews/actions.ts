"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin, requireUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import {
  productIdSchema,
  parseReviewForm,
  parseReviewReportForm,
  reviewIdSchema,
  reviewModerationStatusSchema,
  reviewReportIdSchema,
  reviewReportResolutionSchema,
  reviewReturnToSchema,
} from "@/modules/reviews/validation";
import { getVerifiedPurchaseOrderId } from "@/modules/reviews/logic";

class ReviewActionError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

function productReviewPath(slug: string, notice: string) {
  return `/products/${encodeURIComponent(slug)}?reviewNotice=${encodeURIComponent(notice)}#reviews`;
}

export async function saveProductReview(
  productId: string,
  reviewId: string | null,
  formData: FormData,
) {
  const user = await requireUser();
  const parsedProductId = productIdSchema.safeParse(productId);
  const parsedReviewId =
    reviewId === null ? null : reviewIdSchema.safeParse(reviewId);

  if (
    !parsedProductId.success ||
    (parsedReviewId !== null && !parsedReviewId.success)
  ) {
    redirect("/shop");
  }

  const parsedForm = parseReviewForm(formData);
  const db = getDb();
  const product = await db.product.findUnique({
    where: { id: parsedProductId.data },
    select: {
      id: true,
      slug: true,
      status: true,
      category: {
        select: {
          isActive: true,
          parent: { select: { isActive: true } },
        },
      },
    },
  });

  if (
    !product ||
    product.status !== "ACTIVE" ||
    !product.category.isActive ||
    (product.category.parent && !product.category.parent.isActive)
  ) {
    redirect("/shop");
  }

  if (!parsedForm.success) {
    redirect(productReviewPath(product.slug, "review-invalid"));
  }

  let notice: string | null = null;
  try {
    await db.$transaction(
      async (transaction) => {
        const qualifyingOrders = await transaction.order.findMany({
          where: {
            userId: user.id,
            status: { in: ["DELIVERED", "FULFILLED"] },
            items: { some: { productId: product.id } },
          },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            status: true,
            items: { select: { productId: true } },
          },
        });
        const verifiedPurchaseOrderId = getVerifiedPurchaseOrderId(
          qualifyingOrders,
          product.id,
        );

        if (!verifiedPurchaseOrderId) {
          throw new ReviewActionError("verified-purchase-required");
        }

        const existing = await transaction.review.findUnique({
          where: {
            productId_userId: {
              productId: product.id,
              userId: user.id,
            },
          },
          select: { id: true, deletedAt: true },
        });

        if (parsedReviewId && parsedReviewId.success) {
          if (
            !existing ||
            existing.id !== parsedReviewId.data ||
            existing.deletedAt !== null
          ) {
            throw new ReviewActionError("review-not-found");
          }

          const updated = await transaction.review.updateMany({
            where: {
              id: parsedReviewId.data,
              productId: product.id,
              userId: user.id,
              deletedAt: null,
            },
            data: {
              ...parsedForm.data,
              verifiedPurchaseOrderId,
              status: "PENDING",
              moderatedByUserId: null,
              moderatedAt: null,
            },
          });

          if (updated.count !== 1) {
            throw new ReviewActionError("review-not-found");
          }

          return;
        }

        if (existing && existing.deletedAt === null) {
          throw new ReviewActionError("duplicate-review");
        }

        if (existing) {
          const restored = await transaction.review.updateMany({
            where: {
              id: existing.id,
              productId: product.id,
              userId: user.id,
              deletedAt: { not: null },
            },
            data: {
              ...parsedForm.data,
              verifiedPurchaseOrderId,
              status: "PENDING",
              moderatedByUserId: null,
              moderatedAt: null,
              deletedAt: null,
            },
          });

          if (restored.count !== 1) {
            throw new ReviewActionError("review-conflict");
          }

          return;
        }

        await transaction.review.create({
          data: {
            ...parsedForm.data,
            productId: product.id,
            userId: user.id,
            verifiedPurchaseOrderId,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    if (error instanceof ReviewActionError) {
      notice = error.code;
    } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        notice = "duplicate-review";
      } else if (error.code === "P2034") {
        notice = "review-conflict";
      } else if (error.code === "P2025") {
        notice = "review-not-found";
      } else {
        throw error;
      }
    } else {
      throw error;
    }
  }

  if (notice) {
    redirect(productReviewPath(product.slug, notice));
  }

  revalidatePath(`/products/${product.slug}`);
  revalidatePath("/account/reviews");
  revalidatePath("/admin/reviews");
  redirect(productReviewPath(product.slug, "review-submitted"));
}

export async function deleteProductReview(
  reviewId: string,
  formData: FormData,
) {
  const user = await requireUser();
  const parsedId = reviewIdSchema.safeParse(reviewId);
  const returnTo = reviewReturnToSchema.safeParse(formData.get("returnTo"));

  if (!parsedId.success || !returnTo.success) {
    redirect("/account/reviews?notice=invalid-review");
  }

  const db = getDb();
  const review = await db.review.findFirst({
    where: { id: parsedId.data, userId: user.id, deletedAt: null },
    select: { id: true, product: { select: { slug: true } } },
  });

  if (!review) {
    redirect("/account/reviews?notice=review-not-found");
  }

  const deleted = await db.review.updateMany({
    where: {
      id: review.id,
      userId: user.id,
      deletedAt: null,
    },
    data: { status: "DELETED", deletedAt: new Date() },
  });

  if (deleted.count !== 1) {
    redirect("/account/reviews?notice=review-not-found");
  }

  revalidatePath(`/products/${review.product.slug}`);
  revalidatePath("/account/reviews");
  revalidatePath("/admin/reviews");

  if (returnTo.data === "product") {
    redirect(productReviewPath(review.product.slug, "review-deleted"));
  }

  redirect("/account/reviews?notice=review-deleted");
}

export async function reportProductReview(
  reviewId: string,
  formData: FormData,
) {
  const user = await requireUser();
  const parsedId = reviewIdSchema.safeParse(reviewId);

  if (!parsedId.success) {
    redirect("/shop");
  }

  const review = await getDb().review.findFirst({
    where: {
      id: parsedId.data,
      status: "APPROVED",
      deletedAt: null,
    },
    select: {
      id: true,
      userId: true,
      product: { select: { slug: true } },
    },
  });

  if (!review || review.userId === user.id) {
    redirect("/shop");
  }

  const parsedReason = parseReviewReportForm(formData);
  if (!parsedReason.success) {
    redirect(productReviewPath(review.product.slug, "report-invalid"));
  }

  try {
    await getDb().reviewReport.create({
      data: {
        reviewId: review.id,
        reporterUserId: user.id,
        reason: parsedReason.data.reason,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      redirect(productReviewPath(review.product.slug, "review-already-reported"));
    }

    throw error;
  }

  revalidatePath("/admin/reviews");
  redirect(productReviewPath(review.product.slug, "review-reported"));
}

export async function moderateProductReview(
  reviewId: string,
  formData: FormData,
) {
  const admin = await requireAdmin();
  const parsedId = reviewIdSchema.safeParse(reviewId);
  const status = reviewModerationStatusSchema.safeParse(
    formData.get("status"),
  );

  if (!parsedId.success || !status.success) {
    redirect("/admin/reviews?notice=invalid-review");
  }

  const db = getDb();
  const review = await db.review.findUnique({
    where: { id: parsedId.data },
    select: { id: true, deletedAt: true, product: { select: { slug: true } } },
  });

  if (!review || review.deletedAt !== null) {
    redirect("/admin/reviews?notice=review-not-found");
  }

  const updated = await db.review.updateMany({
    where: { id: review.id, deletedAt: null },
    data: {
      status: status.data,
      moderatedByUserId: admin.id,
      moderatedAt: new Date(),
    },
  });

  if (updated.count !== 1) {
    redirect("/admin/reviews?notice=review-not-found");
  }

  revalidatePath("/admin/reviews");
  revalidatePath(`/products/${review.product.slug}`);
  revalidatePath("/account/reviews");
  redirect(
    `/admin/reviews?notice=${status.data === "APPROVED" ? "review-approved" : "review-rejected"}`,
  );
}

export async function resolveProductReviewReport(
  reportId: string,
  formData: FormData,
) {
  const admin = await requireAdmin();
  const parsedId = reviewReportIdSchema.safeParse(reportId);
  const status = reviewReportResolutionSchema.safeParse(
    formData.get("status"),
  );

  if (!parsedId.success || !status.success) {
    redirect("/admin/reviews?notice=invalid-review");
  }

  const db = getDb();
  const report = await db.reviewReport.findUnique({
    where: { id: parsedId.data },
    select: {
      id: true,
      review: { select: { product: { select: { slug: true } } } },
    },
  });

  if (!report) {
    redirect("/admin/reviews?notice=review-report-not-found");
  }

  const updated = await db.reviewReport.updateMany({
    where: { id: report.id, status: "OPEN" },
    data: {
      status: status.data,
      resolvedByUserId: admin.id,
      resolvedAt: new Date(),
    },
  });

  if (updated.count !== 1) {
    redirect("/admin/reviews?notice=review-report-not-found");
  }

  revalidatePath("/admin/reviews");
  revalidatePath(`/products/${report.review.product.slug}`);
  redirect(
    `/admin/reviews?notice=${status.data === "RESOLVED" ? "report-resolved" : "report-dismissed"}`,
  );
}
