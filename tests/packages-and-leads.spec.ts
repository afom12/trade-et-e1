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
              sellerCanPostProducts: true,
              sellerCanMessage: true,
              sellerCanViewProfiles: true,
              sellerCanReceiveInquiries: true,
              sellerCanRespondDemands: true,
              companyProfileVisibility: true,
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
    await expect(page.getByText("Lead inbox access")).toBeVisible();
    await expect(page.getByText("Post products")).toBeVisible();
    await expect(page.getByText("Message buyers")).toBeVisible();
    await expect(page.getByText("Respond to buyer demands")).toBeVisible();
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

  test("shows simple buyer feature names and limits from the managed package", async ({ page }) => {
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
              id: "buyer-controlled-package",
              slug: "buyer-controlled-package",
              name: "Buyer Growth",
              description: "Managed buyer access",
              price: "5000.00",
              currency: "ETB",
              durationDays: 365,
              maxRequests: 15,
              buyerMaxRfqs: 20,
              buyerMaxSavedProducts: 50,
              buyerCanPostRequests: true,
              buyerCanMessageSuppliers: true,
              buyerCanViewSupplierProfiles: true,
              buyerCanUnlockSupplierContacts: true,
              buyerCanSaveProducts: true,
              track: "INTERNATIONAL_B2B",
              audience: "BUYER",
              features: { summary: [] },
            },
          ],
          catalogContext: { audience: "BUYER" },
          currentSubscription: null,
        }),
      });
    });

    await page.goto("/packages?audience=BUYER");
    await expect(page.getByText("Buyer Growth")).toBeVisible();
    await expect(page.getByText("Post buying requests")).toBeVisible();
    await expect(page.getByText("Message suppliers")).toBeVisible();
    await expect(page.getByText("View supplier profiles")).toBeVisible();
    await expect(page.getByText("Unlock supplier contacts")).toBeVisible();
    await expect(page.getByText("Save products")).toBeVisible();
    await expect(page.getByText("20 buying requests per 30 days")).toBeVisible();
    await expect(page.getByText("15 supplier contact unlocks")).toBeVisible();
    await expect(page.getByText("50 saved products")).toBeVisible();
  });

  test("submits the package callback as a pending buyer subscription request", async ({ page }) => {
    let requestBody: Record<string, string> | null = null;
    await page.route("**/api/packages?**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname !== "/api/packages") return route.fallback();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          packages: [
            {
              id: "buyer-callback-package",
              slug: "buyer-callback-package",
              name: "Buyer Callback Package",
              description: "Sales-assisted buyer access",
              price: "5000.00",
              currency: "ETB",
              durationDays: 30,
              maxRequests: 10,
              track: "INTERNATIONAL_B2B",
              audience: "BUYER",
              features: { summary: [] },
            },
          ],
          catalogContext: { audience: "BUYER" },
          currentSubscription: null,
        }),
      });
    });
    await page.route("**/api/buyer/packages/request", async (route) => {
      requestBody = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Package request submitted and pending admin approval.",
          subscription: { id: "pending-subscription", status: "PENDING" },
        }),
      });
    });

    await page.goto("/packages?audience=BUYER");
    await page.getByRole("button", { name: /Contact Sales \/ Request Callback/i }).click();

    await expect.poll(() => requestBody).toEqual({ packageId: "buyer-callback-package" });
    await expect(page.getByText("Request sent for approval", { exact: true })).toBeVisible();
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
      currency: "ETB",
      returnTo: "/packages",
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
            status: "ACTIVE",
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

  test("keeps secure card payment available while buyer approval is pending", async ({ page }) => {
    await page.route("**/api/packages?**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname !== "/api/packages") return route.fallback();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          packages: [
            {
              id: "pending-buyer-package",
              slug: "pending-buyer-package",
              name: "Pending Buyer Package",
              description: "Buyer sourcing access",
              price: "5000.00",
              currency: "ETB",
              durationDays: 30,
              maxRequests: 10,
              features: { summary: [] },
              track: "INTERNATIONAL_B2B",
              audience: "BUYER",
            },
          ],
          catalogContext: { audience: "BUYER" },
          currentSubscription: {
            id: "pending-subscription",
            packageId: "pending-buyer-package",
            status: "PENDING",
            package: { name: "Pending Buyer Package" },
          },
        }),
      });
    });

    await page.goto("/packages?audience=BUYER");
    await expect(page.getByText(/Approval pending.*pay securely by card/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Pay Online with Card/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Contact Sales \/ Request Callback/i })).toHaveCount(0);
  });

  test("recommends a safe upgrade when the current buyer package lacks supplier profile access", async ({ page }) => {
    let requestedFeature: string | null = null;
    const starter = {
      id: "buyer-starter",
      slug: "buyer-starter",
      name: "Buyer Starter",
      description: "Buying requests only",
      price: "1000.00",
      currency: "ETB",
      durationDays: 365,
      maxRequests: 5,
      buyerMaxRfqs: 5,
      buyerMaxSavedProducts: 0,
      buyerCanPostRequests: true,
      buyerCanViewSupplierProfiles: false,
      buyerCanUnlockSupplierContacts: false,
      buyerCanMessageSuppliers: false,
      buyerCanSaveProducts: false,
      track: "INTERNATIONAL_B2B",
      audience: "BUYER",
      features: { summary: [] },
    };
    const growth = {
      ...starter,
      id: "buyer-growth",
      slug: "buyer-growth",
      name: "Buyer Growth",
      price: "3000.00",
      maxRequests: 15,
      buyerCanViewSupplierProfiles: true,
    };

    await page.route("**/api/packages?**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname !== "/api/packages") return route.fallback();
      requestedFeature = url.searchParams.get("feature");
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          packages: [starter, growth],
          catalogContext: { audience: "BUYER" },
          currentSubscription: {
            id: "active-buyer-starter",
            packageId: starter.id,
            status: "ACTIVE",
            package: starter,
          },
        }),
      });
    });

    await page.goto(
      "/packages?audience=BUYER&track=INTERNATIONAL_B2B&feature=buyerCanViewSupplierProfiles&continue=%2Fmarketplace%2Fb2b%2Fsuppliers"
    );

    await expect(page.getByText("Choose a package that lets you view supplier profiles")).toBeVisible();
    await expect(page.getByText(/Buyer Growth is the lowest-priced valid upgrade/)).toBeVisible();
    await expect(page.getByText("Recommended for your request")).toBeVisible();
    await expect(page.getByRole("button", { name: /Upgrade Online with Card/i })).toHaveCount(1);
    await expect(page.getByText("Current Membership Package")).toBeVisible();
    await expect.poll(() => requestedFeature).toBe("buyerCanViewSupplierProfiles");
  });

  test("recommends a seller package that includes supplier contact access", async ({ page }) => {
    await page.route("**/api/packages?**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname !== "/api/packages") return route.fallback();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          packages: [
            {
              id: "seller-basic",
              slug: "seller-basic",
              name: "Seller Basic",
              description: "Listings only",
              price: "1000.00",
              currency: "ETB",
              durationDays: 365,
              maxRequests: 5,
              track: "INTERNATIONAL_B2B",
              audience: "SELLER",
              sellerCanAccessSupplierContacts: false,
              features: { summary: [] },
            },
            {
              id: "seller-network",
              slug: "seller-network",
              name: "Seller Network",
              description: "Includes supplier contacts",
              price: "3000.00",
              currency: "ETB",
              durationDays: 365,
              maxRequests: 5,
              track: "INTERNATIONAL_B2B",
              audience: "SELLER",
              sellerCanViewProfiles: true,
              sellerCanAccessSupplierContacts: true,
              features: { summary: [] },
            },
          ],
          catalogContext: { audience: "SELLER" },
          currentSubscription: null,
        }),
      });
    });

    await page.goto(
      "/packages?audience=SELLER&track=INTERNATIONAL_B2B&feature=sellerCanAccessSupplierContacts&continue=%2Fmarketplace%2Fb2b%2Fsuppliers"
    );

    await expect(page.getByText("Choose a package that lets you access supplier contacts as a seller")).toBeVisible();
    await expect(page.getByText(/Seller Network is the lowest-priced package/)).toBeVisible();
    await expect(page.getByText("Recommended for your request")).toBeVisible();
    await expect(page.getByText("Access supplier contacts", { exact: true })).toBeVisible();
  });
});
