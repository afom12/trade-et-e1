import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false });

test("homepage server-renders catalog sections without client API waterfalls", async ({ page }) => {
  const homepageApiRequests: string[] = [];
  const promotionVideoRequests: string[] = [];
  page.on("request", (request) => {
    if (/\/api\/(admin\/products|suppliers\/featured|promotions)/.test(request.url())) {
      homepageApiRequests.push(request.url());
    }
    if (/\.(mp4|webm)(\?|$)/i.test(request.url())) {
      promotionVideoRequests.push(request.url());
    }
  });

  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Latest B2B Products" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Featured B2B Wholesale Deals" })).toBeVisible();
  expect(homepageApiRequests).toEqual([]);
  expect(promotionVideoRequests).toEqual([]);

  const managedAd = page.getByTestId("managed-homepage-ad");
  if ((await managedAd.count()) > 0) {
    await expect(managedAd).toHaveAttribute("data-promotion-id", /.+/);
  }
});

test("mobile homepage renders a single bottom navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await expect(page.locator("nav.fixed.bottom-0")).toHaveCount(1);
});
