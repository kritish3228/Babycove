import Link from "next/link";

import {
  deleteProductReview,
  reportProductReview,
  saveProductReview,
} from "@/modules/reviews/actions";
import type { getProductReviewPage } from "@/modules/reviews/data";
import { getVerifiedPurchaseOrderId } from "@/modules/reviews/logic";

type ProductReviewPageData = Awaited<ReturnType<typeof getProductReviewPage>>;

const reviewMessages: Record<string, { kind: "success" | "error"; text: string }> = {
  "review-submitted": {
    kind: "success",
    text: "Thanks for sharing your experience. Your review is awaiting approval.",
  },
  "review-deleted": { kind: "success", text: "Your review was removed." },
  "review-reported": {
    kind: "success",
    text: "Thank you. The review was sent to our team for review.",
  },
  "review-already-reported": {
    kind: "error",
    text: "You have already reported this review.",
  },
  "review-invalid": {
    kind: "error",
    text: "Check your rating and review text. Reviews must be 20–3,000 characters.",
  },
  "verified-purchase-required": {
    kind: "error",
    text: "A delivered purchase of this product is required to submit a review.",
  },
  "duplicate-review": {
    kind: "error",
    text: "You already reviewed this product. Edit your existing review instead.",
  },
  "review-not-found": {
    kind: "error",
    text: "That review could not be found. Refresh the page and try again.",
  },
  "review-conflict": {
    kind: "error",
    text: "Your review could not be saved because another update occurred. Please try again.",
  },
  "report-invalid": {
    kind: "error",
    text: "Enter a report reason between 5 and 500 characters.",
  },
  "report-unavailable": {
    kind: "error",
    text: "This review cannot be reported.",
  },
};

function displayName(name: string | null) {
  return name?.trim() || "BabyCove customer";
}

function ratingStars(rating: number | null) {
  const filled = Math.round(rating ?? 0);
  return `${"★".repeat(filled)}${"☆".repeat(5 - filled)}`;
}

export function ProductReviews({
  productId,
  productSlug,
  data,
  userId,
  notice,
}: {
  productId: string;
  productSlug: string;
  data: ProductReviewPageData;
  userId: string | null;
  notice?: string;
}) {
  const message = notice ? reviewMessages[notice] : undefined;
  const ownReview = data.ownReview;
  const editableReview =
    ownReview && ownReview.deletedAt === null && data.canReview
      ? ownReview
      : null;
  const canEdit = editableReview !== null;
  const canWrite = data.canReview && (!ownReview || ownReview.deletedAt !== null);
  const formAction = saveProductReview.bind(
    null,
    productId,
    editableReview?.id ?? null,
  );

  return (
    <section aria-labelledby="reviews-title" className="product-reviews" id="reviews">
      <div className="product-reviews__heading">
        <div>
          <p className="eyebrow">Customer experiences</p>
          <h2 id="reviews-title">Reviews &amp; ratings</h2>
        </div>
        <div className="product-reviews__heading-actions">
          {data.summary.reviewCount > 0 ? (
            <p className="product-reviews__headline-rating">
              <strong>{data.summary.averageRating?.toFixed(1)}</strong>
              <span aria-label={`${data.summary.averageRating} out of 5 stars`}>
                {ratingStars(data.summary.averageRating)}
              </span>
              <span>{data.summary.reviewCount} reviews</span>
            </p>
          ) : null}
          {canWrite || canEdit ? (
            <a className="product-reviews__write-link" href="#write-review">
              {canEdit ? "Edit your review" : "Write a review"}
            </a>
          ) : null}
        </div>
      </div>

      {message ? (
        <p
          className={`review-notice review-notice--${message.kind}`}
          role={message.kind === "error" ? "alert" : "status"}
        >
          {message.text}
        </p>
      ) : null}

      {data.summary.reviewCount === 0 ? (
        <div className="product-reviews__empty">
          <h3>Be the first to review this product.</h3>
          <p>Only customers with a delivered purchase can leave a review.</p>
        </div>
      ) : (
        <div className="product-reviews__layout">
          <div className="product-reviews__summary">
            <p className="product-reviews__average">
              <strong>{data.summary.averageRating?.toFixed(1)}</strong>
              <span>out of 5</span>
            </p>
            <dl className="review-distribution">
              {data.summary.distribution
                .slice()
                .reverse()
                .map(({ rating, count }) => (
                  <div className="review-distribution__row" key={rating}>
                    <dt>{rating} stars</dt>
                    <dd>
                      <progress
                        aria-label={`${count} ${rating}-star reviews`}
                        max={data.summary.reviewCount}
                        value={count}
                      />
                      <span>{count}</span>
                    </dd>
                  </div>
                ))}
            </dl>
          </div>

          <div aria-live="polite" className="product-review-list">
            {data.reviews.map((review) => {
              const verifiedOrder = review.verifiedPurchaseOrder;
              const verifiedPurchase =
                verifiedOrder.userId === review.userId &&
                getVerifiedPurchaseOrderId([verifiedOrder], productId) ===
                  verifiedOrder.id;

              return (
                <article className="product-review" key={review.id}>
                <header className="product-review__header">
                  <div>
                    <h3>{review.title || `${review.rating}-star review`}</h3>
                    <p>
                      <span aria-label={`${review.rating} out of 5 stars`}>
                        {"★".repeat(review.rating)}
                        {"☆".repeat(5 - review.rating)}
                      </span>
                      <span>{displayName(review.user.name)}</span>
                      {verifiedPurchase ? (
                        <span className="verified-purchase">Verified purchase</span>
                      ) : null}
                    </p>
                  </div>
                  <time dateTime={review.createdAt.toISOString()}>
                    {review.createdAt.toLocaleDateString("en")}
                  </time>
                </header>
                <p className="product-review__body">{review.body}</p>
                {userId && review.userId !== userId ? (
                  <details className="product-review__report">
                    <summary>Report this review</summary>
                    <form
                      action={reportProductReview.bind(
                        null,
                        review.id,
                      )}
                      className="review-form"
                    >
                      <label className="review-field">
                        Why are you reporting this review?
                        <textarea
                          maxLength={500}
                          minLength={5}
                          name="reason"
                          required
                          rows={3}
                        />
                      </label>
                      <button className="text-button" type="submit">
                        Submit report
                      </button>
                    </form>
                  </details>
                ) : null}
              </article>
              );
            })}

            {data.totalPages > 1 ? (
              <nav aria-label="Review pages" className="review-pagination">
                {data.page > 1 ? (
                  <Link href={`${productReviewPath(productSlug, data.page - 1)}#reviews`}>
                    Previous
                  </Link>
                ) : (
                  <span aria-disabled="true">Previous</span>
                )}
                <span>
                  Page {data.page} of {data.totalPages}
                </span>
                {data.page < data.totalPages ? (
                  <Link href={`${productReviewPath(productSlug, data.page + 1)}#reviews`}>
                    Next
                  </Link>
                ) : (
                  <span aria-disabled="true">Next</span>
                )}
              </nav>
            ) : null}
          </div>
        </div>
      )}

      <div className="product-review-write">
        {canWrite || canEdit ? (
          <div>
            <h3>{canEdit ? "Edit your review" : "Write a review"}</h3>
            <p>
              Reviews are checked by our team before they appear publicly. Your
              review will be marked as a verified purchase.
            </p>
            {ownReview && ownReview.status !== "APPROVED" ? (
              <p className="review-status-note">
                Your existing review is {ownReview.status.toLowerCase()}.
              </p>
            ) : null}
            <div className="review-form-container">
              <form action={formAction} className="review-form" id="write-review">
                <label className="review-field">
                  Rating
                  <select
                    defaultValue={editableReview ? String(editableReview.rating) : ""}
                    name="rating"
                    required
                  >
                    <option disabled value="">
                      Choose a rating
                    </option>
                    {[5, 4, 3, 2, 1].map((rating) => (
                      <option key={rating} value={rating}>
                        {rating} {rating === 1 ? "star" : "stars"}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="review-field">
                  Review title <span>(optional)</span>
                  <input
                    defaultValue={editableReview?.title ?? ""}
                    maxLength={120}
                    name="title"
                  />
                </label>
                <label className="review-field">
                  Your review
                  <textarea
                    defaultValue={editableReview?.body ?? ""}
                    maxLength={3000}
                    minLength={20}
                    name="body"
                    required
                    rows={6}
                  />
                  <span>20–3,000 characters</span>
                </label>
                <button className="button button--dark" type="submit">
                  {canEdit ? "Save changes" : "Submit review"}
                </button>
              </form>
              {editableReview ? (
                <form
                  action={deleteProductReview.bind(null, editableReview.id)}
                  className="review-delete-form"
                >
                  <input name="returnTo" type="hidden" value="product" />
                  <button className="text-button" type="submit">
                    Delete my review
                  </button>
                </form>
              ) : null}
            </div>
          </div>
        ) : userId ? (
          <p>
            {ownReview && ownReview.deletedAt === null
              ? `Your review is ${ownReview.status.toLowerCase()} and can be edited after a qualifying delivered purchase.`
              : "A delivered purchase of this product is required before you can write a review."}
          </p>
        ) : (
          <p>
            <Link href={`/login?returnTo=${encodeURIComponent(`/products/${productSlug}#write-review`)}`}>
              Sign in
            </Link>{" "}
            to write a review after a delivered purchase.
          </p>
        )}
      </div>
    </section>
  );
}

function productReviewPath(productSlug: string, page: number) {
  return `/products/${encodeURIComponent(productSlug)}?reviewsPage=${page}`;
}
