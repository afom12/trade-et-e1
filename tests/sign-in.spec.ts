import { expect, test } from "@playwright/test";

test.describe("Sign-in page", () => {
  test("renders new sign-in design and auth mode transitions", async ({ page }) => {
    await page.goto("/sign-in");

    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.locator("#input-email")).toBeVisible();
    await expect(page.locator("#input-password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign In" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Forgot password?" })).toBeVisible();

    await page.getByRole("button", { name: "Forgot password?" }).click();
    await expect(page.getByRole("heading", { name: "Reset password" })).toBeVisible();
    await expect(page.locator("#forgot-email")).toBeVisible();
    await expect(page.getByRole("button", { name: "Send Reset Link" })).toBeVisible();
    await page.getByRole("button", { name: "Back to Sign In" }).click();
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

    await page.getByRole("button", { name: "Sign up" }).click();
    await expect(page.getByRole("heading", { name: "Create an account" })).toBeVisible();
    await expect(page.locator("#input-first-name")).toBeVisible();
    await expect(page.locator("#input-last-name")).toBeVisible();
    await expect(page.locator("#input-confirm-password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
  });

  test("resolves authenticated users through the server-side workspace route", async ({ page }) => {
    const uniqueEmail = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

    await page.goto("/sign-in");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    
    // Toggle to Sign up
    await page.getByText("Sign up", { exact: true }).click();
    
    // Wait for the sign-up form field specifically
    await page.locator("#input-first-name").waitFor({ state: "visible", timeout: 20000 });
    await page.locator("#input-first-name").fill("E2E");
    await page.locator("#input-last-name").fill("User");
    await page.locator("#input-email").fill(uniqueEmail);
    await page.locator("#input-password").fill("Password123");
    await page.locator("#input-confirm-password").fill("Password123");
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL(/\/mydashboard$/, { timeout: 15000 });
    await expect(
      page.getByRole("heading", { name: /How will you use TradeEthiopia\?/i })
    ).toBeVisible();

    await page.goto("/sign-in");
    await expect(page).toHaveURL(/\/mydashboard$/, { timeout: 15000 });
  });
});
