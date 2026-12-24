import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { requireUser } from "@/lib/auth-guard";
import { deleteProductReview } from "@/modules/reviews/actions";
import { getCustomerReviews } from "@/modules/reviews/data";

export const metadata: Metadata = {
  title: "Your reviews",
  description: "Manage your BabyCove product reviews.",
};

const reviewStatusLabels: Record<string, string> = {
  PENDING: "Awaiting approval",
  APPROVED: "Published",
  REJECTED: "Not approved",
  DELETED: "Deleted",
};

const messages: Record<string, string> = {
  "review-deleted": "Your review was removed.",
  "review-not-found": "That review could not be found.",
  "invalid-review": "The review reference was invalid.",
};

export default function AccountReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  return (
    <main className="account-page section-shell">
      <Suspense fallback={<p className="account-loading">Loading your reviews…</p>}>
        <AccountReviewsContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AccountReviewsContent({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const [user, search] = await Promise.all([requireUser(), searchParams]);
  const reviews = await getCustomerReviews(user.id);
  const notice = search.notice ? messages[search.notice] : undefined;

  return (
    <section className="account-card account-reviews">
      <p className="eyebrow">Your BabyCove account</p>
      <div className="order-page-heading">
        <div>
          <h1>My reviews</h1>
          <p>Manage reviews you have submitted for purchased products.</p>
        </div>
        <Link className="text-button" href="/account">
          Back to account
        </Link>
      </div>

      {notice ? (
        <p className="review-notice review-notice--success" role="status">
          {notice}
        </p>
      ) : null}

      {reviews.length === 0 ? (
        <div className="catalog-empty">
          <h2>No reviews yet</h2>
          <p>Your product reviews will appear here after you submit them.</p>
          <Link className="button button--dark" href="/shop">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="account-review-list">
          {reviews.map((review) => {
            const deleted = review.deletedAt !== null;
            return (
              <article className="account-review-card" key={review.id}>
                <div>
                  <p className="eyebrow">
                    {reviewStatusLabels[deleted ? "DELETED" : review.status]}
                  </p>
                  <h2>
                    <Link href={`/products/${encodeURIComponent(review.product.slug)}#reviews`}>
                      {review.product.name}
                    </Link>
                  </h2>
                  <p className="account-review-card__rating">
                    <span aria-label={`${review.rating} out of 5 stars`}>
                      {"★".repeat(review.rating)}
                      {"☆".repeat(5 - review.rating)}
                    </span>
                    <time dateTime={review.updatedAt.toISOString()}>
                      Updated {review.updatedAt.toLocaleDateString("en")}
                    </time>
                  </p>
                  {review.title ? <h3>{review.title}</h3> : null}
                  <p className="account-review-card__body">{review.body}</p>
                </div>
                {!deleted ? (
                  <div className="account-review-card__actions">
                    <Link
                      className="text-button"
                      href={`/products/${encodeURIComponent(review.product.slug)}#write-review`}
                    >
                      Edit
                    </Link>
                    <form action={deleteProductReview.bind(null, review.id)}>
                      <input name="returnTo" type="hidden" value="account" />
                      <button className="text-button" type="submit">
                        Delete
                      </button>
                    </form>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
