import { expect, test, type Page } from "@playwright/test";
import prisma from "@/lib/prisma";

test.afterAll(async () => {
  await prisma.$disconnect();
});

async function signUpAsFreshUser(page: Page) {
  const uniqueEmail = `e2e-company-verification-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

  await page.goto("/sign-in", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Sign up" }).click();

  await page.locator("#input-first-name").fill("E2E");
  await page.locator("#input-last-name").fill("Verifier");
  await page.locator("#input-email").fill(uniqueEmail);
  await page.locator("#input-password").fill("Password123");
  await page.locator("#input-confirm-password").fill("Password123");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/$/);
}

async function signUpAndElevateAdmin(page: Page) {
  const adminEmail = `e2e-company-admin-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const password = "AdminPassword123";

  await page.goto("/sign-in");
  await page.getByText("Sign up", { exact: true }).click();
  await page.locator("#input-first-name").fill("Company");
  await page.locator("#input-last-name").fill("Admin");
  await page.locator("#input-email").fill(adminEmail);
  await page.locator("#input-password").fill(password);
  await page.locator("#input-confirm-password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/$/, { timeout: 15000 });

  await expect(async () => {
    const user = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!user) throw new Error("Admin user not found in DB yet");
    await prisma.user.update({
      where: { email: adminEmail },
      data: { role: "admin" },
    });
  }).toPass({ timeout: 20000 });

  return adminEmail;
}

test.describe("Company verification pages", () => {
  test("redirects unauthenticated users to sign-in page", async ({ page }) => {
    await page.goto("/dashboard/company-verifications", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("redirects signed-in non-admin users away from admin company verification pages", async ({ page }) => {
    await signUpAsFreshUser(page);
    await page.goto("/dashboard/company-verifications", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/$/);
  });

  test("admin can review company docs, submit check, and approval is blocked when any document is not passed", async ({ page }) => {
    const companyStamp = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const companyId = `e2e-company-${companyStamp}`;
    const displayName = `E2E Verification ${companyStamp}`;

    await signUpAndElevateAdmin(page);

    // Seed company with two docs. One doc has WARNING check so approval must fail.
    const now = new Date();
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO "Company" (
          "id", "businessTrack", "legalName", "displayName", "countryCode",
          "region", "city", "addressLine1", "phone", "email", "status",
          "isTrustBadge", "createdAt", "updatedAt"
        ) VALUES (
          ${companyId}, ${"local_ecommerce"}::"BusinessTrack", ${`${displayName} PLC`}, ${displayName}, ${"ET"},
          ${"Addis Ababa"}, ${"Addis Ababa"}, ${"Bole Road"}, ${"+251911111111"}, ${`qa-${companyStamp}@example.com`},
          ${"PENDING_VERIFICATION"}::"CompanyStatus", false, NOW(), NOW()
        )
      `;

      await tx.$executeRaw`
        INSERT INTO "CompanyVerification" (
          "id", "companyId", "status", "submittedAt", "createdAt", "updatedAt"
        ) VALUES (
          ${`e2e-ver-${companyStamp}`}, ${companyId}, ${"IN_REVIEW"}::"VerificationStatus", ${now}, NOW(), NOW()
        )
      `;

      await tx.$executeRaw`
        INSERT INTO "CompanyDocument" (
          "id", "companyId", "type", "fileUrl", "fileHash", "originalFileName", "mimeType", "status", "createdAt", "updatedAt"
        ) VALUES
        (
          ${`e2e-doc-pass-${companyStamp}`}, ${companyId}, ${"TRADE_LICENSE"}::"DocumentType",
          ${"/images/auth-bg3.png"}, ${`hash-pass-${companyStamp}`}, ${"trade-license.png"}, ${"image/png"},
          ${"IN_REVIEW"}::"VerificationStatus", NOW(), NOW()
        ),
        (
          ${`e2e-doc-warn-${companyStamp}`}, ${companyId}, ${"TIN_CERTIFICATE"}::"DocumentType",
          ${"/images/auth-bg3.png"}, ${`hash-warn-${companyStamp}`}, ${"tin-certificate.png"}, ${"image/png"},
          ${"IN_REVIEW"}::"VerificationStatus", NOW(), NOW()
        )
      `;

      await tx.$executeRaw`
        INSERT INTO "VerificationCheck" (
          "id", "companyDocumentId", "checkName", "result", "score", "details", "createdAt"
        ) VALUES
        (
          ${`e2e-check-pass-${companyStamp}`}, ${`e2e-doc-pass-${companyStamp}`}, ${"SEED_PASS"},
          ${"PASS"}::"CheckResult", ${0.9}, ${"Seed pass check"}, NOW()
        ),
        (
          ${`e2e-check-warn-${companyStamp}`}, ${`e2e-doc-warn-${companyStamp}`}, ${"SEED_WARNING"},
          ${"WARNING"}::"CheckResult", ${0.4}, ${"Seed warning check"}, NOW()
        )
      `;
    });

    // 1) Expect company in table
    await page.goto("/dashboard/company-verifications");
    await expect(page).toHaveURL(/\/dashboard\/company-verifications/);
    await expect(page.getByText(displayName, { exact: true })).toBeVisible({ timeout: 15000 });

    // 2) Click review and expect detail route
    const row = page.locator("tr", { hasText: displayName });
    await row.getByRole("link", { name: "Review" }).click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/company-verifications/${companyId}$`), { timeout: 15000 });

    // 3) Open verify modal for WARNING doc, fill and save PASS check
    const warningDocCard = page.locator("article", { hasText: "tin-certificate.png" });
    await warningDocCard.getByRole("button", { name: "Verify" }).click();
    await expect(page.getByRole("heading", { name: "Document Verification Check" })).toBeVisible();
    await page.getByLabel("Result").selectOption("PASS");
    await page.getByLabel("Score (1 - 10)").fill("8.5");
    await page.getByLabel("Details").fill("Manual review pass check");
    await page.getByRole("button", { name: "Save Check" }).click();
    await expect(page.getByRole("heading", { name: "Document Verification Check" })).toBeHidden({ timeout: 15000 });

    // Add another WARNING check to ensure one document is not passed before approval.
    await prisma.$executeRaw`
      INSERT INTO "VerificationCheck" (
        "id", "companyDocumentId", "checkName", "result", "score", "details", "createdAt"
      ) VALUES (
        ${`e2e-check-warn2-${companyStamp}`}, ${`e2e-doc-warn-${companyStamp}`}, ${"SEED_WARNING_LATEST"},
        ${"WARNING"}::"CheckResult", ${0.3}, ${"Latest warning check"}, NOW() + interval '1 second'
      )
    `;
    await page.reload();

    // 4) Try approving; should be blocked because a document latest check is not PASS.
    // 4) Try approving; should be blocked because a document latest check is not PASS.
    // We wait for the sidebar card specifically to avoid hitting other sections.
    const actionCard = page.locator("aside").locator("div", { hasText: "Take Action" }).first();
    const statusSelect = actionCard.locator("select");
    
    // Clicking before selecting can help ensure the element is interactive and hydrated.
    await statusSelect.click();
    await statusSelect.selectOption("APPROVED");
    
    // Explicitly wait for the state sync.
    await expect(statusSelect).toHaveValue("APPROVED");
    
    const updateButton = actionCard.getByRole("button", { name: "Update" });
    await expect(updateButton).toBeEnabled({ timeout: 15000 });
    await updateButton.click();

    await expect(
      page.getByText("All documents must have a PASS verification check before approval.", { exact: true })
    ).toBeVisible({ timeout: 15000 });

    // Status should remain non-approved.
    await expect(page.getByText("IN REVIEW", { exact: false }).first()).toBeVisible();
  });
});
