import { expect, test } from "@playwright/test";

test.describe("Consultancy Service Page", () => {
  test("renders consultancy landing page without console or page errors", async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on("pageerror", (error) => pageErrors.push(error));

    await page.goto("/consultancy");

    // Check title and hero content
    await expect(page).toHaveTitle(/Business Growth & International Trade Consultancy/i);
    await expect(
      page.getByText(/Get expert consultancy before you/i).first()
    ).toBeVisible();

    // Check Our Consultancy Packages section and cards are displayed
    await expect(page.getByRole("heading", { name: /Our Consultancy Packages/i })).toBeVisible();
    await expect(page.getByText("Practical Solutions for Real Business Impact", { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Initial Business Consultation/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Full Business Execution & Management/i })).toBeVisible();

    // Check Add-on services
    await expect(page.getByText("Investor Pitch Deck (up to 15 slides)")).toBeVisible();

    // Check platform disclaimers
    await expect(page.getByText("Prices are VAT not inclusive.")).toBeVisible();

    // Verify no unhandled exceptions occurred on the page
    expect(pageErrors).toEqual([]);
  });

  test("displays package deliverables directly on the cards", async ({ page }) => {
    await page.goto("/consultancy");

    // Deliverables heading directly on the card
    await expect(page.getByText("What's Included & Key Deliverables:").first()).toBeVisible();

    // Check deliverable item from Package 1
    await expect(
      page.getByText("1-on-1 strategic diagnostic with a certified trade advisor")
    ).toBeVisible();

    // Check deliverable item from Package 8
    await expect(
      page.getByText("Bank-ready feasibility study & financial forecast suitable for loan/equity")
    ).toBeVisible();
  });

  test("opens dedicated package application card/modal when selecting a package", async ({ page }) => {
    await page.goto("/consultancy");

    // Click package 1 card button
    const applyBtn = page.getByRole("button", { name: /Apply for this Package/i });
    await expect(applyBtn.first()).toBeVisible();
    await applyBtn.first().click();

    // Modal appears only after package selection
    const modal = page.getByRole("dialog");
    await expect(modal).toBeVisible();

    // Verify package details inside modal
    await expect(modal.getByText(/Consultancy Package Application/i)).toBeVisible();
    await expect(modal.getByRole("heading", { name: "Initial Business Consultation" })).toBeVisible();
    await expect(modal.getByText(/Scope of Deliverables in this Package/i)).toBeVisible();

    // Verify sector dropdown exists in modal
    const sectorSelect = modal.locator("#pkg-sector");
    await expect(sectorSelect).toBeVisible();

    // Verify file upload field exists in modal
    await expect(modal.getByText(/Attach Image or Document/i)).toBeVisible();

    // Verify submit button inside modal
    const modalSubmitBtn = modal.getByRole("button", { name: /Submit Application/i });
    await expect(modalSubmitBtn).toBeVisible();

    // Close modal via Cancel button
    await modal.getByRole("button", { name: /Cancel/i }).click();
    await expect(modal).not.toBeVisible();
  });
});
