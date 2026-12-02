import assert from "node:assert/strict";
import test from "node:test";

import { adminConversationReviewSchema, conversationVisibilitySchema } from "../lib/validation/conversation";

test("conversation visibility accepts only reversible lifecycle actions", () => {
  assert.equal(conversationVisibilitySchema.safeParse({ action: "HIDE" }).success, true);
  assert.equal(conversationVisibilitySchema.safeParse({ action: "RESTORE" }).success, true);
  assert.equal(conversationVisibilitySchema.safeParse({ action: "DELETE" }).success, false);
});

test("admin history review requires an accountable reason", () => {
  assert.equal(adminConversationReviewSchema.safeParse({ reason: "" }).success, false);
  assert.equal(adminConversationReviewSchema.safeParse({ reason: "Active payment dispute review" }).success, true);
});
