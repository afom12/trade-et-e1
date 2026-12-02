import test from "node:test";
import assert from "node:assert/strict";
import { Prisma } from "../app/generated/prisma/client";
import prisma from "../lib/prisma";
import { getExchangeRate } from "../lib/currency-formatting";
import { clearExchangeRateCache, getServerExchangeRate, saveExchangeRate } from "../lib/exchange-rate";

type Delegate = Record<string, unknown>;
const policy = (prisma as unknown as Record<string, Delegate>).platformCommercialPolicy;
const originals = { findUnique: policy.findUnique, upsert: policy.upsert };

test.afterEach(() => {
  policy.findUnique = originals.findUnique;
  policy.upsert = originals.upsert;
  clearExchangeRateCache();
});

test("server exchange rate", async (t) => {
  await t.test("uses the admin rate stored in the database", async () => {
    policy.findUnique = async () => ({ etbPerUsdRate: new Prisma.Decimal("131.5") });
    assert.equal(await getServerExchangeRate(), 131.5);
  });

  await t.test("falls back to the environment rate when none is stored or the read fails", async () => {
    policy.findUnique = async () => null;
    assert.equal(await getServerExchangeRate(), getExchangeRate());
    clearExchangeRateCache();
    policy.findUnique = async () => { throw new Error("database down"); };
    assert.equal(await getServerExchangeRate(), getExchangeRate());
  });

  await t.test("caches briefly and picks up a saved rate immediately", async () => {
    let reads = 0;
    let stored = "120";
    policy.findUnique = async () => { reads++; return { etbPerUsdRate: new Prisma.Decimal(stored) }; };
    policy.upsert = async ({ update }: { update: { etbPerUsdRate: string } }) => { stored = update.etbPerUsdRate; return {}; };

    assert.equal(await getServerExchangeRate(), 120);
    assert.equal(await getServerExchangeRate(), 120);
    assert.equal(reads, 1, "second read is served from the cache");

    await saveExchangeRate(140, "admin-1");
    assert.equal(await getServerExchangeRate(), 140);
  });

  await t.test("rejects invalid rates", async () => {
    await assert.rejects(() => saveExchangeRate(0, "admin-1"), RangeError);
    await assert.rejects(() => saveExchangeRate(Number.NaN, "admin-1"), RangeError);
  });
});
