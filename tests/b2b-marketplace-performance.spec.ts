import { expect, test } from "@playwright/test";

test("B2B marketplace avoids initial product and public supplier API waterfalls", async ({ page }) => {
  const initialDataRequests: string[] = [];

  page.on("request", (request) => {
    if (/\/api\/(admin\/products|suppliers|demands)(\?|$)/.test(request.url())) {
      initialDataRequests.push(request.url());
    }
  });

  await page.goto("/marketplace/b2b");
  await expect(page.getByRole("heading", { name: /Trade Globally/i }).last()).toBeVisible();
  await expect(page.locator('[aria-label^="Supplier phone:"]:visible').first()).toBeVisible();
  await page.waitForTimeout(750);

  expect(initialDataRequests).toEqual([]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("B2B marketplace core content is present in the initial HTML", async ({ page }) => {
    await page.goto("/marketplace/b2b");

    await expect(page.getByRole("heading", { name: /Trade Globally/i }).last()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Featured Products" }).last()).toBeVisible();
  });
});

test("B2B product catalog server-renders URL filters without an initial product API request", async ({ page }) => {
  const productRequests: string[] = [];
  page.on("request", (request) => {
    if (/\/api\/admin\/products(\?|$)/.test(request.url())) productRequests.push(request.url());
  });

  await page.goto("/marketplace/b2b/products?q=coffee&category=Coffee");

  await expect(page.getByPlaceholder(/Search products by title/i)).toHaveValue("coffee");
  await expect(page.getByText("Product Categories")).toBeVisible();
  await expect(page.getByLabel(/Supplier phone:/i).first()).toBeVisible();
  await page.waitForTimeout(200);
  expect(productRequests).toEqual([]);
});

test("signed-out supplier directory uses its server-rendered masked projection", async ({ page }) => {
  const supplierRequests: string[] = [];
  page.on("request", (request) => {
    if (/\/api\/suppliers(\?|$)/.test(request.url())) supplierRequests.push(request.url());
  });

  await page.goto("/marketplace/b2b/suppliers");
  await expect(page.getByRole("heading", { name: /Audited Ethiopian Exporters/i })).toBeVisible();
  await page.waitForTimeout(750);

  expect(supplierRequests).toEqual([]);
});

test("database product detail avoids its initial product API request", async ({ page }) => {
  await page.goto("/marketplace/b2b/products");
  const productLink = page.locator('a[href^="/marketplace/b2b/product/"]').first();
  await expect(productLink).toBeVisible();
  const href = await productLink.getAttribute("href");
  expect(href).toBeTruthy();

  const productRequests: string[] = [];
  page.on("request", (request) => {
    if (/\/api\/admin\/products(\?|$)/.test(request.url())) productRequests.push(request.url());
  });
  await page.goto(href!);
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.getByLabel(/Supplier phone:/i).first()).toBeVisible();
  const productTitle = (await page.locator("h1").first().textContent())?.trim() || "";
  await page.waitForLoadState("networkidle");
  const contactSupplierButton = page.getByRole("button", { name: "Contact Supplier" });
  await contactSupplierButton.click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await expect(page.getByLabel(/Item \/ Product Wanted/i)).toHaveValue(productTitle);
  await expect(page.getByLabel(/Desired Quantity \/ Amount/i)).not.toHaveValue("");
  await page.setViewportSize({ width: 390, height: 844 });
  const modalBox = await page.getByRole("alertdialog").boundingBox();
  expect(modalBox).not.toBeNull();
  expect(modalBox!.x).toBeGreaterThanOrEqual(0);
  expect(modalBox!.width).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Submit Request" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Submit Request" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeVisible();
  await page.waitForTimeout(300);

  expect(productRequests).toEqual([]);
});
