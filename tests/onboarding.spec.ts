import { expect, test } from "@playwright/test";

/**
 * Helper: sign up a fresh user and land on the home page.
 * Returns the unique email so callers can clean up if desired.
 */
async function signUpFreshUser(page: import("@playwright/test").Page) {
  const email = `e2e-onboard-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const password = "Password123";

  // Use networkidle and wait for form to be ready
  await page.goto("/sign-in");
  await page.getByText("Sign up", { exact: true }).click();

  const firstNameInput = page.locator("#input-first-name");
  await firstNameInput.waitFor({ state: "visible", timeout: 20000 });
  
  await firstNameInput.fill("Onboard");
  await page.locator("#input-last-name").fill("Tester");
  await page.locator("#input-email").fill(email);
  await page.locator("#input-password").fill(password);
  await page.locator("#input-confirm-password").fill(password);
  
  // Ensure terms checkbox is checked (it is by default, but let's be sure)
  const termsCheckbox = page.locator("#terms");
  if (!(await termsCheckbox.isChecked())) {
    await termsCheckbox.check();
  }

  await page.getByRole("button", { name: "Create account", exact: true }).click();
  
  // Wait for the URL to become root / and the home page heading to appear
  // This confirms successful sign up and redirect
  await page.waitForURL(/\/$/, { timeout: 30000 });
  await expect(page.getByRole("heading", { name: "Trade smarter across Ethiopia" })).toBeVisible({ timeout: 20000 });

  return email;
}

// ---------------------------------------------------------------------------
// Local Ecommerce Onboarding
// ---------------------------------------------------------------------------
test.describe("Local Ecommerce Onboarding Page", () => {
  test("unauthenticated user is redirected to sign-in", async ({ page }) => {
    await page.goto("/onboarding/local-ecommerce");
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("renders hero, form, and how-it-works sections", async ({ page }) => {
    await signUpFreshUser(page);

    await page.goto("/onboarding/local-ecommerce");
    await expect(page).toHaveURL(/\/onboarding\/local-ecommerce/);

    // ---- Hero section ----
    await expect(
      page.getByRole("heading", { name: "Seller Onboarding – Local Ecommerce" })
    ).toBeVisible();

    // ---- Benefits cards ----
    await expect(page.getByText("Why Join Our Platform?")).toBeVisible();
    await expect(page.getByText("Increase Sales")).toBeVisible();

    // ---- Form section ----
    await expect(page.locator("#onboarding-form")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Local Ecommerce Onboarding" })
    ).toBeVisible();

    // Step 1 fields visible
    await expect(page.getByLabel("Legal Name *")).toBeVisible();
    await expect(page.getByLabel("Display Name *")).toBeVisible();

    // ---- How It Works section ----
    await expect(page.getByRole("heading", { name: "How It Works" })).toBeVisible();
    await expect(page.getByText("Register", { exact: true })).toBeVisible();
  });

  test("multi-step form navigation works", async ({ page }) => {
    await signUpFreshUser(page);

    await page.goto("/onboarding/local-ecommerce");
    
    // Step 1 – Company Identity
    await expect(page.getByText("Step 1 of 3")).toBeVisible();
    await page.waitForTimeout(1000); // Give React time to hydrate and attach event listeners
    
    // Fill required identity fields using labels for better reliability
    await page.getByLabel("Legal Name *").fill("Test Company PLC");
    await page.getByLabel("Display Name *").fill("Test Company");

    // Click Continue
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 2 – Location & Contact
    await expect(page.getByText("Step 2 of 3")).toBeVisible({ timeout: 30000 });
    await expect(page.getByLabel("Region *")).toBeVisible();

    // Fill required location fields
    await page.getByLabel("Region *").fill("Addis Ababa");
    await page.getByLabel("City *").fill("Addis Ababa");
    await page.getByLabel("Address Line 1 *").fill("Bole Road");
    await page.getByLabel("Phone *").fill("+251911000000");
    await page.getByLabel("Email *").fill("company@example.com");

    // Click Continue
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 3 – Verification
    await expect(page.getByText("Step 3 of 3")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Verification Documents")).toBeVisible();

    // Back button goes to step 2
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByText("Step 2 of 3")).toBeVisible();

    // Navigate back to step 1
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByText("Step 1 of 3")).toBeVisible();
    await expect(page.getByLabel("Legal Name *")).toHaveValue("Test Company PLC");
  });

  test("step 1 validation prevents advancing with empty required fields", async ({ page }) => {
    await signUpFreshUser(page);

    await page.goto("/onboarding/local-ecommerce");

    // Try to continue without filling anything
    await page.getByRole("button", { name: "Continue" }).click();

    // Should still be on step 1 and show an error
    await expect(page.getByText("Step 1 of 3")).toBeVisible();
    await expect(page.getByText("Legal company name is required.")).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// International B2B Onboarding
// ---------------------------------------------------------------------------
test.describe("International B2B Onboarding Page", () => {
  test("renders hero, form, and how-it-works sections", async ({ page }) => {
    await signUpFreshUser(page);

    await page.goto("/onboarding/international-b2b");
    await expect(page).toHaveURL(/\/onboarding\/international-b2b/);

    // ---- Hero section ----
    await expect(
      page.getByRole("heading", { name: "Seller Onboarding – International B2B" })
    ).toBeVisible();

    // ---- Form section ----
    await expect(page.locator("#onboarding-form")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "International B2B Onboarding" })
    ).toBeVisible();

    // Step 1 fields visible
    await expect(page.getByLabel("Legal Name *")).toBeVisible();
  });

  test("multi-step form navigation works", async ({ page }) => {
    await signUpFreshUser(page);

    await page.goto("/onboarding/international-b2b");

    // Step 1 – fill and advance
    await expect(page.getByText("Step 1 of 3")).toBeVisible();
    await page.waitForTimeout(1000); // Give React time to hydrate and attach event listeners
    await page.getByLabel("Legal Name *").fill("Global Trading Corp");
    await page.getByLabel("Display Name *").fill("Global Trading");
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 2 – fill and advance
    await expect(page.getByText("Step 2 of 3")).toBeVisible({ timeout: 30000 });
    await page.getByLabel("Region *").fill("Addis Ababa");
    await page.getByLabel("City *").fill("Addis Ababa");
    await page.getByLabel("Address Line 1 *").fill("Churchill Avenue");
    await page.getByLabel("Phone *").fill("+251922000000");
    await page.getByLabel("Email *").fill("global@example.com");
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 3 – verification
    await expect(page.getByText("Step 3 of 3")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Verification Documents")).toBeVisible();
    await expect(page.getByRole("button", { name: "Create Company" })).toBeVisible();
  });
});
