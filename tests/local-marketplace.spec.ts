import { expect, test } from "@playwright/test";

test.describe("Local marketplace", () => {
  test("serves seeded products from PostgreSQL", async ({ request }) => {
    const response = await request.get("/api/marketplace/local/sync");
    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(body.source).toBe("DATABASE");
    expect(body.listings.length).toBeGreaterThan(0);
    expect(body.listings.length).toBeLessThanOrEqual(30);
    expect(body.pagination.limit).toBe(30);
    expect(typeof body.pagination.hasMore).toBe("boolean");
  });

  test("accepts stored seller and location filters", async ({ request }) => {
    const response = await request.get(
      "/api/marketplace/local/sync?search=coffee&city=Addis%20Ababa&limit=30",
    );
    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(body.source).toBe("DATABASE");
    expect(Array.isArray(body.listings)).toBeTruthy();
  });

  test("renders the reference landing-page sections and product imagery", async ({ page }) => {
    await page.goto("/marketplace/local");

    await expect(
      page.getByRole("heading", { name: /Discover\. Buy Local\.\s*Grow Ethiopia\./i })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Shop Products" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Shop by Category" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Featured Ethiopian Products" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Made in Ethiopia Brands" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Why Buy Local?" })).toBeVisible();
  });
});
