import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { towerInvestmentAdminRecipient } from "../app/api/investment-opportunities/tradethiopia-tower/enquiries/route";

const original = {
  TOWER_INVESTMENT_ADMIN_EMAIL: process.env.TOWER_INVESTMENT_ADMIN_EMAIL,
  ADMIN_EMAIL: process.env.ADMIN_EMAIL,
  SMTP_USER: process.env.SMTP_USER,
  GMAIL: process.env.GMAIL,
};

afterEach(() => {
  for (const [key, value] of Object.entries(original)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("Tower management email recipient", () => {
  it("uses the dedicated Tower mailbox first", () => {
    process.env.TOWER_INVESTMENT_ADMIN_EMAIL = "tower@example.com";
    process.env.GMAIL = "legacy@example.com";
    assert.equal(towerInvestmentAdminRecipient(), "tower@example.com");
  });

  it("falls back to the configured Gmail mailbox", () => {
    delete process.env.TOWER_INVESTMENT_ADMIN_EMAIL;
    delete process.env.ADMIN_EMAIL;
    delete process.env.SMTP_USER;
    process.env.GMAIL = "management@example.com";
    assert.equal(towerInvestmentAdminRecipient(), "management@example.com");
  });
});
