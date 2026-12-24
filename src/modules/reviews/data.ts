import "server-only";

import type { ReviewReportStatus, ReviewStatus } from "@prisma/client";
import { io } from "next/cache";

import { getDb } from "@/lib/db";
import {
  buildReviewRatingSummary,
  getVerifiedPurchaseOrderId,
} from "@/modules/reviews/logic";

const productReviewPageSize = 10;
const adminReviewPageSize = 25;

export async function getProductReviewPage(
  productId: string,
  requestedPage: number,
  userId: string | null,
) {
  await io();

  const db = getDb();
  const publicReviewWhere = {
    productId,
    status: "APPROVED" as const,
    deletedAt: null,
  };
  const ratingGroups = await db.review.groupBy({
    by: ["rating"],
    where: publicReviewWhere,
    _count: { _all: true },
  });
  const summary = buildReviewRatingSummary(
    ratingGroups.map((group) => ({
      rating: group.rating,
      count: group._count._all,
    })),
  );
  const reviewCount = summary.reviewCount;
  const totalPages = Math.max(1, Math.ceil(reviewCount / productReviewPageSize));
  const page = Math.max(1, Math.min(requestedPage, totalPages));

  const [reviews, ownReview, qualifyingOrders] = await Promise.all([
    db.review.findMany({
      where: publicReviewWhere,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * productReviewPageSize,
      take: productReviewPageSize,
      select: {
        id: true,
        userId: true,
        rating: true,
        title: true,
        body: true,
        createdAt: true,
        verifiedPurchaseOrder: {
          select: {
            id: true,
            userId: true,
            status: true,
            items: { select: { productId: true } },
          },
        },
        user: { select: { name: true } },
      },
    }),
    userId
      ? db.review.findUnique({
          where: { productId_userId: { productId, userId } },
          select: {
            id: true,
            rating: true,
            title: true,
            body: true,
            status: true,
            deletedAt: true,
          },
        })
      : Promise.resolve(null),
    userId
      ? db.order.findMany({
          where: {
            userId,
            status: { in: ["DELIVERED", "FULFILLED"] },
            items: { some: { productId } },
          },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            status: true,
            items: { select: { productId: true } },
          },
        })
      : Promise.resolve([]),
  ]);

  return {
    summary,
    reviews,
    page,
    totalPages,
    ownReview,
    canReview:
      userId !== null &&
      getVerifiedPurchaseOrderId(qualifyingOrders, productId) !== null,
  };
}

export async function getCustomerReviews(userId: string) {
  await io();

  return getDb().review.findMany({
    where: { userId },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      rating: true,
      title: true,
      body: true,
      status: true,
      deletedAt: true,
      createdAt: true,
      updatedAt: true,
      product: { select: { name: true, slug: true } },
    },
  });
}

export async function getAdminReviews({
  page: requestedPage,
  status,
  reportedOnly,
}: {
  page: number;
  status: ReviewStatus | null;
  reportedOnly: boolean;
}) {
  await io();

  const where = {
    ...(status ? { status } : {}),
    ...(reportedOnly
      ? { reports: { some: { status: "OPEN" as ReviewReportStatus } } }
      : {}),
  };
  const db = getDb();
  const count = await db.review.count({ where });
  const totalPages = Math.max(1, Math.ceil(count / adminReviewPageSize));
  const page = Math.max(1, Math.min(requestedPage, totalPages));
  const reviews = await db.review.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * adminReviewPageSize,
    take: adminReviewPageSize,
    select: {
      id: true,
      rating: true,
      title: true,
      body: true,
      status: true,
      verifiedPurchaseOrderId: true,
      deletedAt: true,
      createdAt: true,
      moderatedAt: true,
      user: { select: { name: true } },
      product: { select: { name: true, slug: true } },
      moderatedBy: { select: { name: true } },
      _count: {
        select: { reports: { where: { status: "OPEN" as ReviewReportStatus } } },
      },
      reports: {
        where: { status: "OPEN" },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          reason: true,
          createdAt: true,
          reporter: { select: { name: true } },
        },
      },
    },
  });

  return { reviews, count, page, totalPages };
}
