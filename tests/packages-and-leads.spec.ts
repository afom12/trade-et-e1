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

  test("submits the package callback as a pending company subscription request for sellers", async ({ page }) => {
    let requestBody: Record<string, string> | null = null;
    await page.route("**/api/packages/checkout-context?**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          companies: [
            {
              id: "company-seller-1",
              displayName: "Seller Company",
              legalName: "Seller Company PLC",
              status: "ACTIVE",
              role: "OWNER",
            },
          ],
          hasTrackCompany: true,
          setupUrl: "/onboarding/international-b2b",
        }),
      });
    });
    await page.route("**/api/company/packages/request", async (route) => {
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

    await page.goto("/packages");
    await page.getByRole("button", { name: /Contact Sales \/ Request Callback/i }).first().click();

    await expect.poll(() => requestBody).toEqual({ packageId: "international-live-package", companyId: "company-seller-1" });
    await expect(page.getByText("Request sent for approval", { exact: true })).toBeVisible();
  });

  test("requires an account before submitting a buyer request", async ({ page }) => {
    await page.goto("/packages");

    // Click the button that opens the lead capture modal
    await page.getByRole("button", { name: /Contact Sales Sourcing Desk/i }).click();

    await expect(page.getByRole("heading", { name: /Request Package Callback/i })).toBeVisible();
    await expect(page.getByText("An account is required", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Create account" })).toHaveAttribute(
      "href",
      /\/sign-in\?tab=signup&callbackUrl=/
    );
    await expect(page.getByRole("link", { name: "Sign in", exact: true })).toHaveAttribute(
      "href",
      /\/sign-in\?callbackUrl=/
    );

    const response = await page.request.post("/api/leads", {
      data: {
        name: "Tadesse Bekele",
        phone: "+251911223344",
        itemRequested: "100 Industrial Water Pumps",
        requestedAmount: "100 Units",
      },
    });
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ code: "AUTH_REQUIRED" });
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
    await page.getByRole("button", { name: /Pay in USD · Card/i }).click();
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
    await page.getByRole("button", { name: /Pay in USD · Card/i }).click();
    await expect.poll(() => checkoutBody).toEqual({
      packageId: "international-live-package",
      companyId: "company-international",
      currency: "ETB",
      returnTo: "/packages",
    });
  });

  test("passes only package, company, and return path to Chapa checkout", async ({ page }) => {
    let checkoutBody: Record<string, string> | null = null;
    await page.route("**/api/packages/checkout-context?**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          companies: [{
            id: "company-international",
            displayName: "Export Company",
            legalName: "Export Company PLC",
            status: "ACTIVE",
            role: "OWNER",
          }],
          hasTrackCompany: true,
          setupUrl: "/onboarding/international-b2b",
        }),
      });
    });
    await page.route("**/api/payments/chapa/initialize", async (route) => {
      checkoutBody = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ checkoutUrl: "/chapa-checkout-test" }),
      });
    });

    await page.goto("/packages");
    await page.getByRole("button", { name: /Pay in ETB · Chapa/i }).click();
    await expect.poll(() => checkoutBody).toEqual({
      packageId: "international-live-package",
      companyId: "company-international",
      returnTo: "/packages",
    });
  });

  test("recovers an HTML-encoded Chapa return and verifies the payment", async ({ page }) => {
    let verifiedReference: string | null = null;
    await page.route("**/api/payments/chapa/verify/**", async (route) => {
      verifiedReference = new URL(route.request().url()).pathname.split("/").at(-1) ?? null;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ status: "SUCCEEDED" }),
      });
    });

    await page.goto(
      "/packages?companyId=company-international&amp;payment=processing&amp;payment_provider=chapa&amp;tx_ref=te-return-123&amp;packageId=international-live-package",
    );

    await expect.poll(() => verifiedReference).toBe("te-return-123");
    await expect(page.getByText("Your package is active", { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/packages\?companyId=company-international$/);
  });

  test("a cancelled Chapa payment never says the payment was received", async ({ page }) => {
    // Older return links still arrive as "processing"; Chapa reports the checkout cancelled.
    await page.route("**/api/payments/chapa/verify/**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: "CANCELLED" }) }));
    await page.goto("/packages?companyId=company-international&payment=processing&payment_provider=chapa&tx_ref=te-cancel-123");
    await expect(page.getByText("Checkout cancelled", { exact: true })).toBeVisible();
    await expect(page.getByText(/Payment received/)).toHaveCount(0);

    // The return route now sends unpaid package purchases back as "cancelled".
    await page.goto("/packages?companyId=company-international&payment=cancelled&payment_provider=chapa");
    await expect(page.getByText("Checkout cancelled", { exact: true })).toBeVisible();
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
    await expect(page.getByRole("button", { name: /Pay in USD · Card/i })).toHaveCount(0);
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
    await expect(page.getByText(/Approval pending\. Pay online/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Pay in USD · Card/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Contact Sales \/ Request Callback/i })).toHaveCount(0);
  });

  test("shows free buyer notice without upgrade prompts when audience=BUYER is visited", async ({ page }) => {
    await page.goto(
      "/packages?audience=BUYER&track=INTERNATIONAL_B2B&feature=buyerCanViewSupplierProfiles&continue=%2Fmarketplace%2Fb2b%2Fsuppliers"
    );

    await expect(page.getByText("Buyer Sourcing Is Completely Free")).toBeVisible();
    await expect(page.getByRole("link", { name: /Start Sourcing for Free/i })).toBeVisible();
    await expect(page.getByText("Choose a package that lets you view supplier profiles")).not.toBeVisible();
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
