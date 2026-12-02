import { expect, test } from "@playwright/test";

test.describe("Sign-in page", () => {
  test("renders new sign-in design and auth mode transitions", async ({ page }) => {
    await page.goto("/sign-in");

    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.locator("#input-email")).toBeVisible();
    await expect(page.locator("#input-password")).toBeVisible();
    await expect(page.locator("#btn-email-submit")).toHaveText("Sign In");
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Forgot password?" })).toBeVisible();

    await page.getByRole("button", { name: "Forgot password?" }).click();
    await expect(page.getByRole("heading", { name: "Forgot your password?" })).toBeVisible();
    await expect(page.locator("#forgot-email")).toBeVisible();
    await expect(page.getByRole("button", { name: "Send Reset Link" })).toBeVisible();
    await page.getByRole("button", { name: "Back to Sign In" }).click();
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

    await page.getByRole("button", { name: "Sign up" }).click();
    await expect(page.getByRole("heading", { name: "Create account" })).toBeVisible();
    await expect(page.locator("#input-first-name")).toBeVisible();
    await expect(page.locator("#input-last-name")).toBeVisible();
    await expect(page.locator("#input-country")).toBeVisible();
    await expect(page.locator("#input-country")).toHaveValue("ET");
    await expect(page.locator("#input-confirm-password")).toBeVisible();
    await expect(page.locator("#btn-email-submit")).toHaveText("Create account");
  });

  test("submits a normalized reset request without revealing account existence", async ({ page }) => {
    let requestBody: { email?: string; redirectTo?: string } = {};
    await page.route("**/api/auth/request-password-reset", async (route) => {
      requestBody = route.request().postDataJSON();
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: true }) });
    });

    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Forgot password?" }).click();
    await page.locator("#forgot-email").fill("PERSON@Example.COM");
    await page.getByRole("button", { name: "Send Reset Link" }).click();

    await expect(page.getByText(/If an account exists for that email/i)).toBeVisible();
    expect(requestBody.email).toBe("person@example.com");
    expect(requestBody.redirectTo).toBe("http://127.0.0.1:3001/sign-in");
  });

  test("handles invalid links and completes a valid password reset", async ({ page }) => {
    await page.goto("/sign-in?error=INVALID_TOKEN");
    await expect(page.getByText(/reset link is invalid or has expired/i)).toBeVisible();
    await expect(page.locator("#forgot-email")).toBeVisible();

    let resetBody: { token?: string; newPassword?: string } = {};
    await page.route("**/api/auth/reset-password", async (route) => {
      resetBody = route.request().postDataJSON();
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: true }) });
    });
    await page.goto("/sign-in?token=test-reset-token");
    await page.locator("#reset-new-password").fill("NewSecurePassword123!");
    await page.locator("#reset-confirm-password").fill("NewSecurePassword123!");
    await page.getByRole("button", { name: "Reset Password" }).click();

    await expect(page).toHaveURL(/\/sign-in\?passwordReset=success$/);
    await expect(page.getByText("Your password has been updated. You can now sign in.")).toBeVisible();
    expect(resetBody).toEqual({ token: "test-reset-token", newPassword: "NewSecurePassword123!" });
  });

  test("resolves authenticated users through the server-side workspace route", async ({ page }) => {
    const uniqueEmail = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

    await page.goto("/sign-in");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    
    // Toggle to Sign up
    const createAccountTab = page.getByRole("button", { name: "Create Account", exact: true });
    await expect(async () => {
      await createAccountTab.click();
      await expect(page.locator("#input-first-name")).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });

    await page.locator("#input-first-name").fill("E2E");
    await page.locator("#input-last-name").fill("User");
    await page.locator("#input-email").fill(uniqueEmail);
    await page.locator("#input-password").fill("Password123");
    await page.locator("#input-confirm-password").fill("Password123");
    await page.locator("#btn-email-submit").click({ force: true });

    // Every account can buy: no "Buyer or Seller?" step, straight to the buyer dashboard.
    await expect(page).toHaveURL(/\/mydashboard\/buyer$/, { timeout: 15000 });
    await expect(page.getByRole("heading", { name: /How will you use TradeEthiopia\?/i })).toHaveCount(0);

    await page.goto("/sign-in?token=authenticated-user-reset-token");
    await expect(page.getByRole("heading", { name: "Set new password" })).toBeVisible();
    await expect(page.locator("#reset-new-password")).toBeVisible();

    await page.goto("/sign-in");
    await expect(page).toHaveURL(/\/mydashboard\/buyer$/, { timeout: 15000 });
  });

  test("a new account goes back to where sign-up started", async ({ page }) => {
    const uniqueEmail = `e2e-return-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
    await page.goto(`/sign-in?tab=signup&callbackUrl=${encodeURIComponent("/marketplace/b2b/products?sell=1")}`);
    await expect(page.locator("#input-first-name")).toBeVisible({ timeout: 20_000 });
    await page.locator("#input-first-name").fill("E2E");
    await page.locator("#input-last-name").fill("Return");
    await page.locator("#input-email").fill(uniqueEmail);
    await page.locator("#input-password").fill("Password123");
    await page.locator("#input-confirm-password").fill("Password123");
    if (!(await page.locator("#terms").isChecked())) await page.locator("#terms").check();
    await page.locator("#btn-email-submit").click({ force: true });

    // Back on the page, the Sell journey opens and the flag leaves the address.
    await expect(page.getByRole("heading", { name: "Where do you want to sell?" })).toBeVisible({ timeout: 30_000 });
    await expect(page).toHaveURL(/\/marketplace\/b2b\/products$/);
  });

  test("allows returning to home page from sign-in via Back to Home navigation", async ({ page }) => {
    await page.goto("/sign-in?callbackUrl=%2Fonboarding%2Finternational-b2b");
    const backToHomeLinks = page.getByRole("link", { name: "Back to Home" });
    await expect(backToHomeLinks.first()).toBeVisible();
    await expect(backToHomeLinks.first()).toHaveAttribute("href", "/");

    // A click during hydration can be cancelled by the router's initial
    // history update, so retry until the navigation to "/" commits.
    await expect(async () => {
      await backToHomeLinks.first().click();
      await expect(page).toHaveURL(/\/$/, { timeout: 5_000 });
    }).toPass({ timeout: 30_000 });
  });
});
