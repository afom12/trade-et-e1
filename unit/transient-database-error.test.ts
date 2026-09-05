import assert from "node:assert/strict";
import test from "node:test";
import { isTransientDatabaseError, retryOnce } from "../lib/transient-database-error";

test("recognizes nested transient Neon connection failures", () => {
  const error = { message: "Failed to get session", cause: { code: "EAI_AGAIN" } };
  assert.equal(isTransientDatabaseError(error), true);
  assert.equal(
    isTransientDatabaseError(new Error("Client network socket disconnected before secure TLS connection was established")),
    true
  );
  assert.equal(isTransientDatabaseError(new Error("Invalid company data")), false);
});

test("retries an operation once", async () => {
  let attempts = 0;
  const result = await retryOnce(async () => {
    attempts += 1;
    if (attempts === 1) throw new Error("temporary");
    return "connected";
  });
  assert.equal(result, "connected");
  assert.equal(attempts, 2);
});
