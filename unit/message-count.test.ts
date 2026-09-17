import assert from "node:assert/strict";
import test from "node:test";

import { formatUnreadMessageCount, normalizeUnreadMessageCount } from "../lib/message-count";

test("normalizes real unread message counts safely", () => {
  assert.equal(normalizeUnreadMessageCount(3), 3);
  assert.equal(normalizeUnreadMessageCount("12"), 12);
  assert.equal(normalizeUnreadMessageCount(-1), 0);
  assert.equal(normalizeUnreadMessageCount("invalid"), 0);
  assert.equal(normalizeUnreadMessageCount(1200), 999);
});

test("formats large mobile message badges compactly", () => {
  assert.equal(formatUnreadMessageCount(9), "9");
  assert.equal(formatUnreadMessageCount(100), "99+");
});
