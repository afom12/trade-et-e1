import { expect, test } from "@playwright/test";

test.describe("Supplier directory response handling", () => {
  test("protects the admin company product wizard", async ({ page }) => {
    await page.goto("/dashboard/suppliers/example-company/products/new");

    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("keeps the page usable when the supplier API returns an empty error response", async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on("pageerror", (error) => pageErrors.push(error));

    await page.route("**/api/suppliers?**", async (route) => {
      await route.fulfill({ status: 500, contentType: "text/plain", body: "" });
    });

    await page.goto("/marketplace/b2b/suppliers");

    await expect(page.getByText("Couldn’t load suppliers", { exact: true })).toBeVisible();
    await expect(page.getByText("No suppliers found.")).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
