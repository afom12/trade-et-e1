import { expect, test } from "@playwright/test";

const item = {
  cartId: "cart-e2e-1", productId: "1005001", skuId: "sku-1", name: "E2E Travel Mug", price: "12.50",
  currency: "USD", quantity: 2, image: "", properties: {}, storeName: "AliExpress", addedAt: "2026-10-30T08:00:00.000Z",
};

test("a signed-out visitor keeps the cart and signs in only at checkout", async ({ page }) => {
  await page.addInitScript((saved) => {
    if (!window.localStorage.getItem("cart")) window.localStorage.setItem("cart", saved);
  }, JSON.stringify([item]));
  let checkoutCalls = 0;
  await page.route("**/api/ae/stripe", (route) => {
    checkoutCalls += 1;
    return route.fulfill({ status: 401, json: { error: "Unauthorized" } });
  });

  await page.goto("/global/cart", { waitUntil: "domcontentloaded" });
  await expect(page.getByText("E2E Travel Mug")).toBeVisible();
  const checkout = page.getByRole("button", { name: /Sign in to checkout/ });
  await expect(checkout).toBeVisible();
  await checkout.click();

  // Straight to sign-in, returning to the cart; no failed checkout attempt.
  await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2Fglobal%2Fcart$/);
  expect(checkoutCalls).toBe(0);
  const saved = await page.evaluate(() => window.localStorage.getItem("cart"));
  expect(JSON.parse(saved ?? "[]")).toHaveLength(1);
});
