import test from "node:test";
import assert from "node:assert/strict";
import { shouldSubmitForReview, verificationReminder } from "../lib/seller-verification-reminder";

const both = ["TRADE_LICENSE", "TIN_CERTIFICATE"];

test("verification reminders never block selling and go quiet once approved", async (t) => {
  await t.test("approved: nothing to show", () => {
    assert.equal(verificationReminder({ status: "APPROVED", documentTypes: both }), null);
  });

  await t.test("missing documents are named, with a way to add them", () => {
    const reminder = verificationReminder({ status: "NOT_SUBMITTED", documentTypes: ["TRADE_LICENSE"] });
    assert.equal(reminder?.tone, "action");
    assert.equal(reminder?.title, "Add your TIN Certificate");
    assert.equal(verificationReminder({ status: null, documentTypes: [] })?.title, "Add your Trade License and TIN Certificate");
  });

  await t.test("under review is information only", () => {
    const reminder = verificationReminder({ status: "IN_REVIEW", documentTypes: both });
    assert.equal(reminder?.tone, "info");
    assert.equal(reminder?.cta, undefined);
  });

  await t.test("changes requested show the admin's reason", () => {
    const reminder = verificationReminder({ status: "REJECTED", documentTypes: both, rejectionReason: "TIN certificate is blurry." });
    assert.equal(reminder?.body, "TIN certificate is blurry.");
    assert.equal(reminder?.cta, "Update documents");
  });
});

test("documents are sent for review once both required ones are uploaded", () => {
  assert.equal(shouldSubmitForReview("NOT_SUBMITTED", both), true);
  assert.equal(shouldSubmitForReview(undefined, both), true);
  assert.equal(shouldSubmitForReview("REJECTED", both), true, "re-upload after changes requested");
  assert.equal(shouldSubmitForReview("NOT_SUBMITTED", ["TRADE_LICENSE"]), false);
  assert.equal(shouldSubmitForReview("IN_REVIEW", both), false, "never re-submits while in review");
  assert.equal(shouldSubmitForReview("APPROVED", both), false);
});
