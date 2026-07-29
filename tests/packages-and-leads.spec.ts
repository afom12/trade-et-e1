import { expect, test } from "@playwright/test";

test.describe("Service Packages and Smart Lead Capture Flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/packages?**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname !== "/api/packages") {
        await route.fallback();
        return;
      }
      const track = url.searchParams.get("track");
      const isInternational = track === "INTERNATIONAL_B2B";
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          packages: [
            {
              id: isInternational ? "international-live-package" : "local-live-package",
              slug: isInternational ? "international-live" : "local-live",
              name: isInternational ? "Live International Growth" : "Live Local Growth",
              description: "Admin-managed package description",
              price: isInternational ? "42000.00" : "18000.00",
              currency: "ETB",
              durationDays: 365,
              maxRequests: 20,
              maxListings: isInternational ? 50 : 25,
              featuredListings: true,
              verifiedBadgeEligible: true,
              leadAccess: true,
              analyticsAccess: isInternational,
              prioritySupport: false,
              marketplaceVisibility: true,
              maxTeamMembers: 5,
              track: isInternational ? "INTERNATIONAL_B2B" : "LOCAL_B2B",
              audience: "SELLER",
              features: { summary: ["Verified lead access", "Account support"] },
              isPopular: true,
            },
          ],
          currentSubscription: null,
        }),
      });
    });
  });

  test("renders live package data for each seller business track", async ({ page }) => {
    const catalogRequests: Array<{ audience: string | null; track: string | null }> = [];
    await page.route("**/api/packages?**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === "/api/packages") {
        catalogRequests.push({
          audience: url.searchParams.get("audience"),
          track: url.searchParams.get("track"),
        });
      }
      await route.fallback();
    });

    await page.goto("/packages");

    await expect(
      page.getByRole("heading", { name: /Empowering Ethiopian Businesses/i })
    ).toBeVisible();

    await expect(page.getByText("Live International Growth")).toBeVisible();
    await expect(page.getByText("50 active product posts")).toBeVisible();
    await expect(page.getByText("Advanced analytics")).toBeVisible();
    await expect(page.getByText("Featured listing eligibility")).toBeVisible();
    await page.getByRole("button", { name: "Local B2B" }).click();
    await expect(page.getByText("Live Local Growth")).toBeVisible();
    await expect(page.getByText("25 active product posts")).toBeVisible();
    await expect(page.getByText("Live International Growth")).not.toBeVisible();
    await expect(page.getByRole("button", { name: /Contact Sales Sourcing Desk/i })).toBeVisible();
    await expect.poll(() => catalogRequests).toContainEqual({
      audience: "SELLER",
      track: "INTERNATIONAL_B2B",
    });
    await expect.poll(() => catalogRequests).toContainEqual({
      audience: "SELLER",
      track: "LOCAL_B2B",
    });
  });

  test("opens smart lead modal and allows submitting buyer request", async ({ page }) => {
    await page.route("**/api/leads", async (route) => {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ message: "Request submitted successfully!" }),
      });
    });
    await page.goto("/packages");

    // Click the button that opens the lead capture modal
    await page.getByRole("button", { name: /Contact Sales Sourcing Desk/i }).click();

    // Verify modal header is visible
    await expect(
      page.getByRole("heading", { name: /Request Package Callback/i })
    ).toBeVisible();

    // Fill form
    await page.getByLabel(/Full Name/i).fill("Tadesse Bekele");
    await page.getByLabel(/Phone Number/i).fill("+251911223344");
    await page.getByLabel(/Item \/ Product Wanted/i).fill("100 Industrial Water Pumps");
    await page.getByLabel(/Desired Quantity /i).fill("100 Units");

    // Submit form
    await page.getByRole("button", { name: "Submit Request" }).click();

    // Expect success message
    await expect(page.getByText(/Request Received!/i)).toBeVisible({ timeout: 10000 });
  });

  test("requires sign-in before starting online package payment", async ({ page }) => {
    await page.route("**/api/packages/checkout-context?**", async (route) => {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ error: "Unauthorized" }),
      });
    });

    await page.goto("/packages");
    await page.getByRole("button", { name: /Pay Online with Card/i }).click();
    await expect(page).toHaveURL(/\/sign-in\?callbackUrl=/);
  });

  test("passes the eligible seller company to existing Stripe checkout", async ({ page }) => {
    let checkoutBody: Record<string, string> | null = null;
    await page.route("**/api/packages/checkout-context?**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          companies: [
            {
              id: "company-international",
              displayName: "Export Company",
              legalName: "Export Company PLC",
              status: "ACTIVE",
              role: "OWNER",
            },
          ],
          hasTrackCompany: true,
          setupUrl: "/onboarding/international-b2b",
        }),
      });
    });
    await page.route("**/api/packages/stripe", async (route) => {
      checkoutBody = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ url: "/stripe-checkout-test" }),
      });
    });

    await page.goto("/packages");
    await page.getByRole("button", { name: /Pay Online with Card/i }).click();
    await expect.poll(() => checkoutBody).toEqual({
      packageId: "international-live-package",
      companyId: "company-international",
    });
  });

  test("does not offer another payment while the service has an active package", async ({ page }) => {
    await page.route("**/api/packages?**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname !== "/api/packages") {
        await route.fallback();
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          packages: [
            {
              id: "international-upgrade-package",
              slug: "international-upgrade",
              name: "International Upgrade",
              description: "Another package in the same service",
              price: "65000.00",
              currency: "ETB",
              durationDays: 365,
              maxRequests: 50,
              maxListings: 100,
              features: { summary: ["Export access"] },
              track: "INTERNATIONAL_B2B",
              audience: "SELLER",
            },
          ],
          currentSubscription: {
            id: "active-subscription",
            packageId: "current-package",
            endDate: new Date(Date.now() + 30 * 86400000).toISOString(),
            package: { name: "Current Export Package" },
          },
        }),
      });
    });

    await page.goto("/packages");
    await expect(page.getByText("Covered by Current Export Package")).toBeVisible();
    await expect(page.getByRole("button", { name: /Pay Online with Card/i })).toHaveCount(0);
  });
});
