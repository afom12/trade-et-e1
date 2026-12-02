import { expect, test } from "@playwright/test";

test("Tower enquiry endpoint rejects an incomplete enquiry", async ({ request }) => {
  const response = await request.post("/api/investment-opportunities/tradethiopia-tower/enquiries", {
    data: { fullName: "Test Investor" },
  });
  expect(response.status()).toBe(400);
});

test("the old /investment- address redirects to /investment", async ({ page }) => {
  await page.goto("/investment-", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/investment$/);
  await expect(page.getByRole("heading", { name: "TradeEthiopia Tower", exact: true })).toBeVisible();
});
