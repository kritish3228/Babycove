import assert from "node:assert/strict";
import test from "node:test";

import {
  parseReviewForm,
  parseReviewReportForm,
} from "./validation.ts";

function makeReviewForm(overrides = {}) {
  const form = new FormData();
  const values = {
    rating: "5",
    title: "",
    body: "A useful, detailed product review.",
    ...overrides,
  };

  for (const [key, value] of Object.entries(values)) {
    form.set(key, value);
  }

  return form;
}

test("accepts a bounded review and normalizes an empty optional title", () => {
  const result = parseReviewForm(makeReviewForm());

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.rating, 5);
    assert.equal(result.data.title, null);
    assert.equal(result.data.body, "A useful, detailed product review.");
  }
});

test("rejects fractional, out-of-range, and short review submissions", () => {
  assert.equal(parseReviewForm(makeReviewForm({ rating: "2.5" })).success, false);
  assert.equal(parseReviewForm(makeReviewForm({ rating: "6" })).success, false);
  assert.equal(parseReviewForm(makeReviewForm({ body: "Too short." })).success, false);
});

test("validates report reasons and rejects unsupported control characters", () => {
  const valid = new FormData();
  valid.set("reason", "This review contains an unrelated advertisement.");
  assert.equal(parseReviewReportForm(valid).success, true);

  const invalid = new FormData();
  invalid.set("reason", "bad\u0000 reason");
  assert.equal(parseReviewReportForm(invalid).success, false);
});
