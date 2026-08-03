import test from "node:test";
import assert from "node:assert/strict";
import {
  convertEtbToUsd,
  convertUsdToEtb,
  formatCurrency,
  detectUserCurrencyFromHeaders,
  getExchangeRate,
  setExchangeRate,
} from "../lib/currency-formatting";

test("currency formatting & exchange rate calculations", async (t) => {
  await t.test("uses default exchange rate of 125.0 and supports runtime updates", () => {
    assert.equal(getExchangeRate(), 125.0);
    setExchangeRate(135.0);
    assert.equal(getExchangeRate(), 135.0);
    setExchangeRate(125.0); // restore
  });

  await t.test("converts ETB to USD accurately", () => {
    assert.equal(convertEtbToUsd(15900, 125.0), 127.2);
    assert.equal(convertEtbToUsd(26000, 125.0), 208.0);
    assert.equal(convertEtbToUsd(0, 125.0), 0);
  });

  await t.test("converts USD to ETB accurately", () => {
    assert.equal(convertUsdToEtb(127.2, 125.0), 15900);
    assert.equal(convertUsdToEtb(208.0, 125.0), 26000);
  });

  await t.test("formats currency strings cleanly", () => {
    assert.equal(formatCurrency(127.2, "USD"), "$127.20 USD");
    assert.equal(formatCurrency(208, "USD"), "$208 USD");
    assert.equal(formatCurrency(15900, "ETB"), "15,900 ETB");
    assert.equal(formatCurrency(0, "ETB"), "Free");
  });

  await t.test("detects location currency from country headers", () => {
    const etHeaders = new Headers({ "x-vercel-ip-country": "ET" });
    assert.equal(detectUserCurrencyFromHeaders(etHeaders), "ETB");

    const usHeaders = new Headers({ "x-vercel-ip-country": "US" });
    assert.equal(detectUserCurrencyFromHeaders(usHeaders), "USD");

    const keHeaders = { "cf-ipcountry": "KE" };
    assert.equal(detectUserCurrencyFromHeaders(keHeaders), "USD");

    assert.equal(detectUserCurrencyFromHeaders(null), "ETB");
  });
});
