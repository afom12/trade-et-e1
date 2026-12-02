import assert from "node:assert/strict";
import test from "node:test";

import { getConversationReplyBlockMessage } from "../lib/conversation-reply-block";

test("explains that a named lead can still be an unregistered guest", () => {
  const message = getConversationReplyBlockMessage("BUYER_EMAIL_REQUIRED");

  assert.match(message, /guest inquiry/i);
  assert.match(message, /name was entered on the request form/i);
  assert.match(message, /does not confirm registration/i);
});

test("shows the correct package message for buyers and sellers", () => {
  assert.match(
    getConversationReplyBlockMessage("BUYER_MESSAGE_ACCESS_REQUIRED"),
    /buyer package/i
  );
  assert.match(
    getConversationReplyBlockMessage("SELLER_MESSAGE_ACCESS_REQUIRED"),
    /seller package/i
  );
});

test("uses a neutral fallback for an unknown block reason", () => {
  assert.equal(
    getConversationReplyBlockMessage("FUTURE_BLOCK_CODE"),
    "Messaging is unavailable for this conversation."
  );
});
