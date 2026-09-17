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

  test("organizes local B2B product details around wholesale buying terms", async ({ page, request }) => {
    const response = await request.get("/api/marketplace/local/sync?limit=30");
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    const wholesaleProduct = body.listings.find(
      (listing: { track?: string }) => listing.track === "B2B_WHOLESALE",
    );

    test.skip(!wholesaleProduct, "The current test seed has no approved local B2B listing.");
    await page.route(/\/api\/marketplace\/local\/sync\?id=/, async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ success: true, listings: [wholesaleProduct] }),
      });
    });
    await page.goto(`/marketplace/local/product/${wholesaleProduct.id}`);

    await expect(page.getByRole("heading", { name: wholesaleProduct.title })).toBeVisible();
    await expect(page.getByLabel("Local B2B listing summary")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Wholesale order details" })).toBeVisible();
    await expect(page.getByText("Minimum order", { exact: true })).toBeVisible();
    await expect(page.getByText("Selling unit", { exact: true })).toBeVisible();
    const callSupplier = page.getByRole("link", { name: /Call Supplier:/ });
    await expect(callSupplier).toBeVisible();
    await expect(callSupplier).toHaveAttribute("href", /^tel:\+?\d/);
    await expect(
      page.locator('a[href^="https://wa.me/"]').filter({ hasText: "Chat on WhatsApp" }),
    ).toBeVisible();
  });

  test("opens a Local B2B catalog product on its shareable detail page", async ({ page }) => {
    const product = {
      id: "local-b2b-shareable-product",
      title: "Wholesale Ethiopian Coffee",
      subtitle: "Factory-packed local coffee",
      category: "Agriculture & Food",
      price: "ETB 18,500",
      moq: "10 bags",
      unit: "Bag",
      image: "/placeholder-product.png",
      images: ["/placeholder-product.png", "/wooden-coffee-table.png"],
      brand: "Ethiopian Coffee Cooperative",
      contact: "+251911234567",
      district: "Bishoftu",
      city: "Addis Ababa",
      condition: "New",
      isVerified: true,
      status: "APPROVED",
      track: "B2B_WHOLESALE",
      description: "Locally roasted coffee supplied in wholesale quantities.",
      sellerCompany: "Ethiopian Coffee Cooperative",
    };

    await page.route("**/api/admin/local-products?track=B2B_WHOLESALE**", (route) =>
      route.fulfill({ contentType: "application/json", body: JSON.stringify({ products: [product] }) }),
    );
    await page.route(/\/api\/marketplace\/local\/sync\?id=/, (route) =>
      route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ success: true, listings: [product] }),
      }),
    );

    await page.goto("/marketplace/local/wholesale/products");
    await expect(page.getByRole("button", { name: `Share ${product.title}` })).toBeVisible();
    await expect(page.getByRole("link", { name: `Call supplier for ${product.title}` })).toHaveAttribute(
      "href",
      `tel:${product.contact}`,
    );
    await page.getByRole("link", { name: `View details for ${product.title}` }).click();

    await expect(page).toHaveURL(`/marketplace/local/product/${product.id}`);
    await expect(page.getByRole("heading", { name: product.title })).toBeVisible();
    await expect(page.getByLabel("Local B2B listing summary")).toBeVisible();
    await expect(page.getByRole("button", { name: "Photo 2" })).toBeVisible();
    await expect(page.getByText("Bishoftu", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Bishoftu, Addis Ababa", { exact: true })).toHaveCount(0);
  });
});
