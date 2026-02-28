import { expect, test } from "@playwright/test";

test.describe("Sign-in page", () => {
  test("renders sign-in defaults and supports switching to sign-up", async ({ page }) => {
    const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";

    await page.goto(`${baseUrl}/sign-in`);

    await expect(page.getByText("Trade Ethiopia", { exact: true })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Sign In" })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("tab", { name: "Sign In" })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#input-email")).toBeVisible();
    await expect(page.locator("#input-password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Initiate Secure Login" })).toBeVisible();

    await page.getByRole("tab", { name: "Sign Up" }).click();

    await expect(page.getByRole("tab", { name: "Sign Up" })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#input-name")).toBeVisible();
    await expect(page.getByRole("button", { name: "Authorize New Account" })).toBeVisible();
  });
});
