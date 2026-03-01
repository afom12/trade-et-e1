import { expect, test } from "@playwright/test";

test.describe("Sign-in page", () => {
  test("renders sign-in defaults and supports switching to sign-up", async ({ page }) => {
    const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";

    await page.goto(`${baseUrl}/sign-in`);

    await expect(page.getByText("Trade Ethiopia", { exact: true })).toBeVisible();
    const signInTab = page.getByRole("tab", { name: "Sign In" });
    const signOutButton = page.getByRole("button", { name: /sign out/i });

    await expect
      .poll(
        async () => {
          if (await signInTab.count()) return "tabs";
          if (await signOutButton.count()) return "session";
          return "loading";
        },
        { timeout: 20000 }
      )
      .not.toBe("loading");

    if (await signOutButton.count()) {
      await signOutButton.click();
    }

    await expect(signInTab).toBeVisible({ timeout: 15000 });
    await expect(signInTab).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#input-email")).toBeVisible();
    await expect(page.locator("#input-password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Initiate Secure Login" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Forgot password?" })).toBeVisible();

    await page.getByRole("button", { name: "Forgot password?" }).click();
    await expect(page.locator("#forgot-email")).toBeVisible();
    await expect(page.getByRole("button", { name: "Send Reset Link" })).toBeVisible();
    await page.getByRole("button", { name: "Back to Sign In" }).click();
    await expect(signInTab).toBeVisible();

    await page.getByRole("tab", { name: "Sign Up" }).click();

    await expect(page.getByRole("tab", { name: "Sign Up" })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#input-name")).toBeVisible();
    await expect(page.getByRole("button", { name: "Authorize New Account" })).toBeVisible();
  });
});
