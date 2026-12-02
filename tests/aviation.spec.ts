import { expect, test, type Page } from "@playwright/test";

const NOTICE =
  "TradeEthiopia provides aviation introductions and marketplace services. All companies, aircraft, documents and transaction terms remain subject to independent verification.";

/** Listings render after a database query, which can be slow over remote connections. */
async function gotoListings(page: Page, path = "/aviation/listings") {
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "Find Aircraft" })).toBeVisible({ timeout: 30_000 });
}

/**
 * Picks a filter and waits until the page applied it. Each filter submits the
 * form, a full page reload, and the dropdown is on screen before its change
 * handler is attached, so a pick in that gap does nothing and is retried.
 */
async function chooseFilter(page: Page, name: string, value: string, appliedUrl: RegExp) {
  await expect(async () => {
    await page.getByRole("combobox", { name }).selectOption(value);
    await expect(page).toHaveURL(appliedUrl, { timeout: 15_000 });
  }).toPass({ timeout: 60_000 });
}

test.describe("Aviation & Aircraft hub", () => {
  test("homepage rail links the aviation sector card to /aviation", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const rail = page.locator('[data-testid="business-hubs-rail"]:visible');
    const card = rail.getByRole("link", { name: "Visit Aviation & Aircraft Sector Hub" });
    await expect(card).toHaveAttribute("href", "/aviation");
    await expect(rail.getByText("AV · Sector hub")).toBeAttached();
    await expect(rail.getByText("NEW", { exact: true })).toBeAttached();
  });

  test("landing page shows actions, eight categories and the notice", async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on("pageerror", (error) => pageErrors.push(error));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/aviation");

    await expect(page.getByRole("heading", { name: "Aviation & Aircraft", level: 1 })).toBeVisible();
    await expect(page.getByText("Business Hub · Sector").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Find Aircraft" })).toHaveAttribute("href", "/aviation/listings");
    await expect(page.getByRole("link", { name: "Submit Aircraft Requirement" })).toHaveAttribute("href", "/aviation/enquiry?type=requirement");
    await expect(page.getByRole("link", { name: "List an Opportunity" })).toHaveAttribute("href", "/aviation/enquiry?type=listing");

    // Mobile: the three actions stack full width and meet the 44px tap target.
    const box = await page.getByRole("link", { name: "Find Aircraft" }).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.width ?? 0).toBeGreaterThan(300);

    const tiles = page.getByRole("region", { name: "Categories" }).getByRole("link");
    await expect(tiles).toHaveCount(8);
    await expect(page.getByRole("link", { name: "ACMI / Wet Lease" })).toHaveAttribute("href", "/aviation/listings?category=acmi");
    await expect(page.getByText(NOTICE)).toBeVisible();
    await expect(page.getByText(/checkout|add to cart/i)).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("listings page offers filters and the no-match requirement link", async ({ page }) => {
    await gotoListings(page, "/aviation/listings?category=lease");
    await expect(page.getByRole("heading", { name: "Find Aircraft" })).toBeVisible();
    for (const chip of ["All", "Sale", "Lease", "ACMI", "Charter", "Cargo", "Parts", "Training", "Partnerships"]) {
      await expect(page.getByRole("navigation", { name: "Listing categories" }).getByRole("link", { name: chip, exact: true })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: "Lease", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: /Submit your requirement/ })).toHaveAttribute("href", "/aviation/enquiry?type=requirement");
  });

  test("country dropdown lists every region and country, grouped", async ({ page }) => {
    await gotoListings(page, "/aviation/listings");
    const select = page.getByRole("combobox", { name: "Country" });
    const optionCount = await select.locator("option").count();
    expect(optionCount).toBeGreaterThan(200);
    for (const label of ["Regions", "Africa", "Europe", "Middle East", "Asia", "Americas", "Oceania"]) {
      await expect(select.locator(`optgroup[label="${label}"]`)).toHaveCount(1);
    }
    for (const country of ["Ethiopia", "Japan", "Canada", "New Zealand", "Türkiye", "United Arab Emirates"]) {
      await expect(select.locator(`option[value="${country}"]`)).toHaveCount(1);
    }
  });

  test("choosing a country applies the filter immediately", async ({ page }) => {
    test.slow();
    await gotoListings(page, "/aviation/listings");
    await chooseFilter(page, "Country", "Ethiopia", /country=Ethiopia/);
    await expect(page.getByRole("combobox", { name: "Country" })).toHaveValue("Ethiopia", { timeout: 30_000 });
    await expect(page.getByRole("link", { name: "Clear filters" })).toBeVisible({ timeout: 30_000 });

    const cards = page.getByTestId("aviation-listings").getByRole("article");
    const count = await cards.count();
    for (let index = 0; index < count; index += 1) {
      await expect(cards.nth(index)).toContainText("Ethiopia");
    }
    await expect(page.getByTestId("aviation-result-count")).toContainText(`${count} listing`);

    await chooseFilter(page, "Deal type", "Service", /deal=Service/);
    await expect(page).toHaveURL(/country=Ethiopia/);
  });

  test("search matches categories and country aliases, and filters clear", async ({ page }) => {
    await gotoListings(page, "/aviation/listings");
    const search = page.getByRole("searchbox", { name: "Search aviation listings" });

    await search.fill("parts");
    await search.press("Enter");
    await expect(page).toHaveURL(/q=parts/);
    await expect(search).toHaveValue("parts");
    const partsCards = page.getByTestId("aviation-listings").getByRole("article");
    for (let index = 0; index < (await partsCards.count()); index += 1) {
      await expect(partsCards.nth(index)).toContainText(/parts/i);
    }

    await gotoListings(page, "/aviation/listings?q=UAE");
    const uaeCards = page.getByTestId("aviation-listings").getByRole("article");
    for (let index = 0; index < (await uaeCards.count()); index += 1) {
      await expect(uaeCards.nth(index)).toContainText(/United Arab Emirates|Dubai|UAE/);
    }

    await gotoListings(page, "/aviation/listings?q=zzzz-no-such-aircraft");
    await expect(page.getByText("No approved listings match your search yet.")).toBeVisible();
    await expect(page.getByTestId("aviation-result-count")).toContainText("0 listings");
    await page.getByRole("link", { name: "Clear filters" }).click();
    await expect(page).toHaveURL(/\/aviation\/listings$/);
  });

  test("region and alias filters resolve to canonical labels", async ({ page }) => {
    await gotoListings(page, "/aviation/listings?country=usa");
    await expect(page.getByRole("combobox", { name: "Country" })).toHaveValue("United States");
    await gotoListings(page, "/aviation/listings?country=middle-east");
    await expect(page.getByRole("combobox", { name: "Country" })).toHaveValue("Middle East");
    await expect(page.getByText("Showing opportunities in Middle East.")).toBeVisible();
  });

  test("category chips keep the other filters", async ({ page }) => {
    await gotoListings(page, "/aviation/listings?country=Europe&q=lease");
    const chip = page.getByRole("navigation", { name: "Listing categories" }).getByRole("link", { name: "Cargo", exact: true });
    await expect(chip).toHaveAttribute("href", "/aviation/listings?q=lease&category=cargo&country=Europe");
  });

  test("enquiry form pre-selects the type, validates, and shows the pending message", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route("**/api/aviation/enquiries", async (route) => {
      const body = route.request().postData() ?? "";
      expect(body).toContain('name="requestType"');
      expect(body).toContain("listing");
      await route.fulfill({ status: 201, json: { success: true, submissionId: "test-ref" } });
    });
    await page.goto("/aviation/enquiry?type=listing");
    // Let a cold dev server finish compiling before typing into controlled inputs.
    await page.waitForLoadState("networkidle");

    await expect(page.getByRole("heading", { name: "List an Opportunity" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "List offer" })).toBeChecked();
    await expect(page.getByText("Sent to a TradeEthiopia administrator for review. Not published automatically. No online payment.")).toBeVisible();

    await page.getByRole("button", { name: "Submit for review" }).click();
    await expect(page.getByText("Name and company are required.")).toBeVisible();

    // Validation just focused this field; retry until the controlled value sticks.
    const nameField = page.getByLabel("Name and company");
    await expect(async () => {
      await nameField.fill("Abebe Kebede, Horizon Air");
      await expect(nameField).toHaveValue("Abebe Kebede, Horizon Air", { timeout: 1000 });
    }).toPass();
    await page.getByLabel("Country").fill("Ethiopia");
    await page.getByLabel("Email").fill("abebe@example.com");
    await page.getByLabel("Telephone").fill("+251911234567");
    await page.getByLabel("Aircraft or service required").fill("ATR 72-600 for sale");
    await page.getByLabel("Deal type").selectOption("Sale");
    await page.getByLabel("Budget range").selectOption("$5M–$20M");
    await page.getByRole("button", { name: "Submit for review" }).click();

    await expect(
      page.getByText("Thank you. Your submission is pending review. A TradeEthiopia administrator will check it and contact you. Nothing is published until approved."),
    ).toBeVisible();
  });

  test("enquiry API rejects invalid payloads and silently drops honeypot hits", async ({ request }) => {
    const invalid = await request.post("/api/aviation/enquiries", { multipart: { requestType: "requirement", email: "bad" } });
    expect(invalid.status()).toBe(400);

    const bot = await request.post("/api/aviation/enquiries", { multipart: { requestType: "requirement", website: "http://spam.example" } });
    expect(bot.status()).toBe(201);
  });

  test("country hub pages link to aviation listings for that country", async ({ page }) => {
    await page.goto("/business-hubs/dubai-uae");
    await expect(page.getByRole("link", { name: /Aviation & Aircraft/ })).toHaveAttribute("href", "/aviation/listings?country=dubai-uae");
  });
});
