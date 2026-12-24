import type { Metadata } from "next";
import Link from "next/link";

import { AdminNotice } from "@/components/admin/admin-notice";
import { moderateProductReview, resolveProductReviewReport } from "@/modules/reviews/actions";
import { getAdminReviews } from "@/modules/reviews/data";
import { reviewStatusFilterSchema } from "@/modules/reviews/validation";

export const metadata: Metadata = {
  title: "Customer reviews",
  description: "Review and moderate BabyCove customer reviews and reports.",
};

const statusLabels = {
  PENDING: "Awaiting approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  DELETED: "Deleted",
};

const reviewStatuses = reviewStatusFilterSchema.options;

type SearchParams = Record<string, string | string[] | undefined>;

function getSingleValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

function parsePage(value: string) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
}

function buildPageHref(
  page: number,
  status: string,
  reportedOnly: boolean,
) {
  const params = new URLSearchParams({ page: String(page) });
  if (status) params.set("status", status);
  if (reportedOnly) params.set("reportedOnly", "true");
  return `/admin/reviews?${params.toString()}`;
}

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const search = await searchParams;
  const requestedStatus = getSingleValue(search.status);
  const parsedStatus = reviewStatusFilterSchema.safeParse(requestedStatus);
  const status = parsedStatus.success ? parsedStatus.data : null;
  const reportedOnly = getSingleValue(search.reportedOnly) === "true";
  const requestedPage = parsePage(getSingleValue(search.page));
  const result = await getAdminReviews({
    page: requestedPage,
    status,
    reportedOnly,
  });

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Customer operations</p>
          <h1>Customer reviews</h1>
          <p>Approve reviews and resolve customer reports.</p>
        </div>
      </div>
      <AdminNotice notice={search.notice} />
      <form className="admin-filters admin-review-filters" method="get">
        <label className="admin-field">
          Review status
          <select defaultValue={status ?? ""} name="status">
            <option value="">All statuses</option>
            {reviewStatuses.map((reviewStatus) => (
              <option key={reviewStatus} value={reviewStatus}>
                {statusLabels[reviewStatus]}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-review-filter-checkbox">
          <input
            defaultChecked={reportedOnly}
            name="reportedOnly"
            type="checkbox"
            value="true"
          />
          Show only reviews with open reports
        </label>
        <button className="admin-button admin-button--secondary" type="submit">
          Apply filters
        </button>
      </form>

      <p className="admin-help">
        {result.count} review(s) match these filters. Customer email addresses
        are not shown here.
      </p>

      {result.reviews.length === 0 ? (
        <div className="admin-panel">
          <h2>No reviews found</h2>
          <p>Customer reviews and reports will appear here.</p>
        </div>
      ) : (
        <div className="admin-review-list">
          {result.reviews.map((review) => (
            <article className="admin-panel admin-review-card" key={review.id}>
              <div className="admin-review-card__heading">
                <div>
                  <p className="admin-eyebrow">
                    {statusLabels[review.status]} · {review.rating}/5 stars
                  </p>
                  <h2>
                    <Link href={`/products/${encodeURIComponent(review.product.slug)}#reviews`}>
                      {review.product.name}
                    </Link>
                  </h2>
                  <p>
                    By {review.user.name?.trim() || "BabyCove customer"} ·{" "}
                    {review.createdAt.toLocaleDateString("en")}
                    {review.verifiedPurchaseOrderId
                      ? " · Verified purchase"
                      : ""}
                  </p>
                </div>
                {review._count.reports > 0 ? (
                  <strong className="admin-review-report-count">
                    {review._count.reports} report(s)
                  </strong>
                ) : null}
              </div>
              {review.title ? <h3>{review.title}</h3> : null}
              <p className="admin-review-card__body">{review.body}</p>
              {review.moderatedAt ? (
                <p className="admin-help">
                  Moderated {review.moderatedAt.toLocaleDateString("en")}
                  {review.moderatedBy?.name
                    ? ` by ${review.moderatedBy.name}`
                    : ""}
                  .
                </p>
              ) : null}

              {review.reports.length > 0 ? (
                <section aria-label="Open reports" className="admin-review-reports">
                  <h3>Open reports</h3>
                  {review.reports.map((report) => (
                    <div className="admin-review-report" key={report.id}>
                      <p>
                        <strong>
                          {report.reporter.name?.trim() || "BabyCove customer"}
                        </strong>{" "}
                        · {report.createdAt.toLocaleDateString("en")}
                      </p>
                      <p>{report.reason}</p>
                      <div className="admin-review-actions">
                        <form
                          action={resolveProductReviewReport.bind(
                            null,
                            report.id,
                          )}
                        >
                          <input name="status" type="hidden" value="RESOLVED" />
                          <button
                            className="admin-button admin-button--secondary admin-button--small"
                            type="submit"
                          >
                            Resolve report
                          </button>
                        </form>
                        <form
                          action={resolveProductReviewReport.bind(
                            null,
                            report.id,
                          )}
                        >
                          <input name="status" type="hidden" value="DISMISSED" />
                          <button
                            className="admin-button admin-button--secondary admin-button--small"
                            type="submit"
                          >
                            Dismiss report
                          </button>
                        </form>
                      </div>
                    </div>
                  ))}
                  {review._count.reports > review.reports.length ? (
                    <p className="admin-help">
                      Showing the 5 most recent open reports.
                    </p>
                  ) : null}
                </section>
              ) : null}

              {review.deletedAt === null ? (
                <div className="admin-review-actions">
                  <form action={moderateProductReview.bind(null, review.id)}>
                    <input name="status" type="hidden" value="APPROVED" />
                    <button className="admin-button" type="submit">
                      Approve
                    </button>
                  </form>
                  <form action={moderateProductReview.bind(null, review.id)}>
                    <input name="status" type="hidden" value="REJECTED" />
                    <button
                      className="admin-button admin-button--secondary"
                      type="submit"
                    >
                      Reject / hide
                    </button>
                  </form>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      {result.totalPages > 1 ? (
        <nav aria-label="Review moderation pages" className="review-pagination">
          {result.page > 1 ? (
            <Link
              href={buildPageHref(
                result.page - 1,
                status ?? "",
                reportedOnly,
              )}
            >
              Previous
            </Link>
          ) : (
            <span aria-disabled="true">Previous</span>
          )}
          <span>
            Page {result.page} of {result.totalPages}
          </span>
          {result.page < result.totalPages ? (
            <Link
              href={buildPageHref(
                result.page + 1,
                status ?? "",
                reportedOnly,
              )}
            >
              Next
            </Link>
          ) : (
            <span aria-disabled="true">Next</span>
          )}
        </nav>
      ) : null}
    </section>
  );
}
