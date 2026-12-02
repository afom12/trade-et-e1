import test from "node:test";
import assert from "node:assert/strict";
import { Prisma } from "../app/generated/prisma/client";
import { countryChangeRefusal } from "../lib/company-country-change";

type Row = Record<string, unknown>;

/** Client fake: what the company holds and which payments are open. */
function client(options: { localPackage?: Row | null; legacyLocal?: Row | null; intents?: Row[]; manual?: Row[] } = {}) {
  return {
    newPkgSubscription: {
      findFirst: async () => options.localPackage ?? null,
      findMany: async () => options.manual ?? [],
    },
    userSubscription: { findFirst: async () => options.legacyLocal ?? null },
    chapaPaymentIntent: { findMany: async () => options.intents ?? [] },
    newPkgPlan: {
      findMany: async () => [{ id: "plan-local", name: "Local B2B", marketplaces: ["LOCAL_B2B"] }],
    },
  } as unknown as Prisma.TransactionClient;
}

const owner = { companyId: "company-1", role: "OWNER", adminAccess: false, verificationStatus: "PENDING" };

test("changing the business country", async (t) => {
  await t.test("an unverified owner may move to or from Ethiopia when nothing local is held", async () => {
    assert.equal(await countryChangeRefusal(client(), { ...owner, from: "ET", to: "KE" }), null);
    assert.equal(await countryChangeRefusal(client(), { ...owner, from: "KE", to: "ET" }), null);
  });

  await t.test("keeping the same country is always allowed, even when verified", async () => {
    assert.equal(await countryChangeRefusal(client(), { ...owner, verificationStatus: "APPROVED", from: "ET", to: "ET" }), null);
  });

  await t.test("rejects an unknown country code", async () => {
    assert.equal((await countryChangeRefusal(client(), { ...owner, from: "ET", to: "XX" }))?.status, 400);
  });

  await t.test("only the owner or a company admin can change it", async () => {
    const refusal = await countryChangeRefusal(client(), { ...owner, role: "STAFF", from: "ET", to: "KE" });
    assert.equal(refusal?.status, 403);
  });

  await t.test("is locked once verification is approved, except for platform admins", async () => {
    assert.equal((await countryChangeRefusal(client(), { ...owner, verificationStatus: "APPROVED", from: "ET", to: "KE" }))?.status, 409);
    assert.equal(
      await countryChangeRefusal(client(), { ...owner, role: null, adminAccess: true, verificationStatus: "APPROVED", from: "ET", to: "KE" }),
      null,
    );
  });

  await t.test("cannot leave Ethiopia while holding a local package", async () => {
    const refusal = await countryChangeRefusal(client({ localPackage: { planName: "Local B2B Starter" } }), { ...owner, from: "ET", to: "US" });
    assert.equal(refusal?.status, 409);
    assert.match(refusal!.error, /Local B2B Starter/);
    const legacy = await countryChangeRefusal(client({ legacyLocal: { package: { name: "Local Package 1" } } }), { ...owner, from: "ET", to: "US" });
    assert.match(legacy!.error, /Local Package 1/);
  });

  await t.test("cannot leave Ethiopia with an open Chapa payment", async () => {
    const intents = [{
      id: "intent-1", transactionReference: "te-1", newPkgPlanIds: ["plan-local"], amount: new Prisma.Decimal("10"),
      currency: "ETB", checkoutUrl: "https://checkout.chapa.co/x", createdAt: new Date(),
    }];
    const refusal = await countryChangeRefusal(client({ intents }), { ...owner, from: "ET", to: "KE" });
    assert.equal(refusal?.status, 409);
    assert.match(refusal!.error, /Chapa/);
  });

  await t.test("moving to Ethiopia is never blocked by held packages", async () => {
    assert.equal(await countryChangeRefusal(client({ localPackage: { planName: "x" } }), { ...owner, from: "KE", to: "ET" }), null);
  });
});
