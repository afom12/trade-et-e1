import test from "node:test";
import assert from "node:assert/strict";
import { emailDeliveryTarget } from "../lib/sendEmail";

const saved = { delivery: process.env.EMAIL_DELIVERY, redirect: process.env.EMAIL_REDIRECT_TO };
test.afterEach(() => {
  if (saved.delivery === undefined) delete process.env.EMAIL_DELIVERY;
  else process.env.EMAIL_DELIVERY = saved.delivery;
  if (saved.redirect === undefined) delete process.env.EMAIL_REDIRECT_TO;
  else process.env.EMAIL_REDIRECT_TO = saved.redirect;
});

test("development email safety", async (t) => {
  await t.test("production (nothing set) delivers to the real recipient unchanged", () => {
    delete process.env.EMAIL_DELIVERY;
    delete process.env.EMAIL_REDIRECT_TO;
    assert.deepEqual(emailDeliveryTarget("buyer@example.com", "Hello"), { to: "buyer@example.com", subject: "Hello" });
  });

  await t.test("EMAIL_DELIVERY=disabled sends nothing", () => {
    process.env.EMAIL_DELIVERY = "disabled";
    process.env.EMAIL_REDIRECT_TO = "team@example.com";
    assert.equal(emailDeliveryTarget("buyer@example.com", "Hello"), null);
  });

  await t.test("EMAIL_REDIRECT_TO sends to the team inbox and names the intended recipient", () => {
    delete process.env.EMAIL_DELIVERY;
    process.env.EMAIL_REDIRECT_TO = "team@example.com";
    assert.deepEqual(emailDeliveryTarget("buyer@example.com", "Hello"), {
      to: "team@example.com",
      subject: "[TEST, for buyer@example.com] Hello",
    });
  });
});
