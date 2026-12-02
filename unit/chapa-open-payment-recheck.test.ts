import test from "node:test";
import assert from "node:assert/strict";
import prisma from "../lib/prisma";
import { reconcileOpenChapaPayments } from "../lib/payments/chapa/package-payments";

type Delegate = Record<string, unknown>;
const intents = (prisma as unknown as Record<string, Delegate>).chapaPaymentIntent;
const originalFindMany = intents.findMany;
test.afterEach(() => { intents.findMany = originalFindMany; });

function capture() {
  const calls: Array<{ where: Record<string, unknown> }> = [];
  intents.findMany = async (arg: { where: Record<string, unknown> }) => { calls.push(arg); return []; };
  return calls;
}

test("open Chapa payment re-check", async (t) => {
  await t.test("page loads skip payments checked within the window", async () => {
    const calls = capture();
    const before = Date.now();
    await reconcileOpenChapaPayments("company-1", { freshWithinMs: 15_000 });
    const or = calls[0].where.OR as Array<{ verifiedAt: null | { lt: Date } }>;
    assert.equal(or[0].verifiedAt, null);
    const cutoff = (or[1].verifiedAt as { lt: Date }).lt.getTime();
    assert.ok(cutoff <= before - 15_000 + 50 && cutoff >= before - 15_000 - 1000);
  });

  await t.test("pay and cancel actions always check fresh", async () => {
    const calls = capture();
    await reconcileOpenChapaPayments("company-1");
    assert.equal(calls[0].where.OR, undefined);
    assert.equal(calls[0].where.companyId, "company-1");
  });
});
