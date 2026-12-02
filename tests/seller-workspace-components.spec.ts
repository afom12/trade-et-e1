import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";

// Isolated browser regression for the seller workspace: real components,
// mocked session/router/APIs, no database writes.
let harnessScript: string;

test.beforeAll(async () => {
  const result = await build({
    stdin: { contents: `
      import React from 'react';
      import { createRoot } from 'react-dom/client';
      import { PostMarketplaceChooser } from './features/company-dashboard/components/post-marketplace-chooser';
      import { PackageAccessRefresh } from './features/company-dashboard/components/package-access-refresh';
      import { BecomeSellerModal } from './features/buyer-dashboard/components/become-seller-modal';
      import { PackageManagerPackagesPanel } from './features/company-dashboard/components/package-manager-packages-panel';
      import RoleSelector from './features/onboarding/components/role-selector';
      import { CompanyOnboardingForm } from './features/onboarding/components/company-onboarding-form';
      import { CompanyDocumentsPanel } from './features/company-dashboard/components/company-documents-panel';
      const params = new URL(location.href).searchParams;
      const view = params.get('view');
      const full = params.get('full') === '1';
      const intl = { track: 'INTERNATIONAL_B2B', canPost: true, used: full ? 301 : 2, maxListings: 301, remaining: full ? 0 : 299 };
      const locked = { canPost: false, used: 0, maxListings: 0, remaining: 0, expiresOn: null, daysLeft: null };
      const marketplaces = [
        { marketplace: 'INTERNATIONAL_B2B', ...intl, expiresOn: 'Nov 13, 2026', daysLeft: 31, packages: [
          { id: 'a', name: 'global', status: 'ACTIVE', maxListings: 300, endsOn: 'Nov 13, 2026', daysLeft: 31, endsAt: '2026-11-13T00:00:00.000Z' },
          { id: 'b', name: 'best', status: 'ACTIVE', maxListings: 1, endsOn: 'Oct 20, 2026', daysLeft: 7, endsAt: '2026-10-20T00:00:00.000Z' },
          { id: 'p', name: 'Premium Export 12 months', status: 'PENDING', maxListings: 100, endsOn: null, daysLeft: null, endsAt: null },
          { id: 'e', name: 'Trial', status: 'EXPIRED', maxListings: 1, endsOn: 'Oct 3, 2026', daysLeft: null, endsAt: null },
        ] },
        { marketplace: 'AFRICA_B2B', ...intl, expiresOn: 'Nov 13, 2026', daysLeft: 31, packages: [
          { id: 'af', name: 'Africa B2B', status: 'ACTIVE', maxListings: 1, endsOn: 'Nov 13, 2026', daysLeft: 31, endsAt: '2026-11-13T00:00:00.000Z' },
        ] },
        { marketplace: 'GLOBAL_MARKET', track: 'INTERNATIONAL_B2B', ...locked, packages: [] },
        { marketplace: 'LOCAL_B2B', track: 'LOCAL_B2B', ...locked, packages: [] },
        { marketplace: 'LOCAL_SHOP', track: null, ...locked, canPost: true, used: 3, maxListings: 10, remaining: 7, packages: [] },
      ];
      const content = Object.fromEntries(marketplaces.map((m) => [m.marketplace, <p>{m.marketplace} content</p>]));
      const app = view === 'packages'
        ? <PackageManagerPackagesPanel companyId="company-1" countryCode={params.get('country') || 'ET'} />
        : view === 'documents'
        ? <CompanyDocumentsPanel companyId="company-1" />
        : view === 'onboarding'
        ? <CompanyOnboardingForm selectedMarkets={['international_b2b']} />
        : view === 'role'
        ? <RoleSelector />
        : view === 'post'
        ? <PostMarketplaceChooser companyId="company-1" initialMarketplace={null} marketplaces={marketplaces} content={content} />
        : view === 'refresh'
          ? <PackageAccessRefresh pending={false} nextExpiry={null} />
          : <BecomeSellerModal isOpen onClose={() => { window.__closed = true; }} />;
      createRoot(document.getElementById('root')).render(app);
    `, loader: "tsx", resolveDir: process.cwd() },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    define: { "process.env.NODE_ENV": '"development"' },
    plugins: [{
      name: "next-browser-adapters",
      setup(builder) {
        builder.onResolve({ filter: /^(next\/(navigation|link)|@\/lib\/auth-client)$/ }, args => ({ path: args.path, namespace: "adapter" }));
        builder.onLoad({ filter: /.*/, namespace: "adapter" }, args => ({
          contents: {
            "next/navigation": "const router = { push(href) { (window.__pushed ||= []).push(href); }, replace(href) { (window.__replaced ||= []).push(href); }, refresh() { window.__refreshed = (window.__refreshed || 0) + 1; } }; export const useRouter = () => router; export const usePathname = () => '/mydashboard/buyer';",
            "next/link": "import React from 'react'; export default function Link({ href, children, ...rest }) { return React.createElement('a', { href, ...rest }, children); }",
            "@/lib/auth-client": "export const authClient = { useSession: () => ({ data: { user: { id: 'user-1' } }, isPending: false }) };",
          }[args.path],
          loader: "js", resolveDir: process.cwd(),
        }));
      },
    }],
  });
  harnessScript = result.outputFiles[0].text;
});

async function mount(page: Page, query: string) {
  // Only the document itself; API calls fall through to each test's mocks.
  await page.route(url => url.hostname === "harness.test" && url.pathname === "/", route =>
    route.fulfill({ contentType: "text/html", body: '<html><body style="margin:0;font-family:sans-serif"><div id="root"></div></body></html>' }));
  await page.goto(`http://harness.test/?${query}`);
  await page.addScriptTag({ content: harnessScript });
}

const windowValue = (page: Page, key: string) => page.evaluate((name) => (window as unknown as Record<string, unknown>)[name], key);

const bundlePlans = [1, 6, 12].map((months, index) => ({
  id: `bundle-${months}`, slug: `custom-bundle-${months}`, name: "All access",
  description: "One subscription. Every market.",
  marketplaces: ["LOCAL_SHOP", "LOCAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET", "INTERNATIONAL_B2B"],
  price: [149, 649, 1099][index], currency: "USD", termMonths: months,
  maxListings: 600, services: ["POST_PRODUCTS"], paymentChannel: "STRIPE", isActive: true,
  checkoutAmounts: { chapaEtb: 20000, chapaAvailable: true, stripeUsd: [149, 649, 1099][index] },
}));

async function mockBundleCatalog(page: Page, country: string, active = true) {
  await page.addInitScript(code => localStorage.setItem("trade_et_seller_country", code), country);
  await page.route("**/api/**", route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/seller-status")) return route.fulfill({ json: { authenticated: true, hasCompany: false } });
    if (path.endsWith("/quotes")) return route.fulfill({ json: { quotes: {}, openPayments: [] } });
    if (path.endsWith("/subscriptions") || path.endsWith("/me")) return route.fulfill({ json: { subscriptions: [] } });
    if (path.endsWith("/new-pkgcontroller")) return route.fulfill({ json: { packages: [
      { ...bundlePlans[0], id: "free", slug: "free", name: "Free", price: 0, termMonths: 0, paymentChannel: "FREE", isActive: true },
      ...bundlePlans.map(p => ({ ...p, isActive: active })),
    ] } });
    return route.fulfill({ json: {} });
  });
}

test("All Access seller journey selects a custom bundle and hands its live price to checkout", async ({ page }) => {
  await mockBundleCatalog(page, "ET");
  await mount(page, "view=sell");
  await page.getByRole("button", { name: "All Access", exact: true }).click();
  await expect(page.getByText("All Access · 5 markets selected", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: /6 months Plan/ }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByText("All Marketplaces", { exact: true })).toBeVisible();
  await expect(page.getByText("USD 649", { exact: true }).last()).toBeVisible();
  await page.getByRole("button", { name: "Proceed to Local Payment (Chapa)" }).click();
  expect(await windowValue(page, "__pushed")).toEqual(["/seller-package-checkout"]);
  const cart = await page.evaluate(() => JSON.parse(localStorage.getItem("trade_et_seller_package_cart") || "[]"));
  expect(cart).toHaveLength(1);
  expect(cart[0]).toMatchObject({ planId: "bundle-6", marketId: "all_markets", price: 649 });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("trade_et_seller_selected_markets") || "[]"))).toHaveLength(5);
});

test("All Access is unavailable in the journey for archived-only catalogs or foreign businesses", async ({ page }) => {
  for (const [country, active] of [["ET", false], ["KE", true]] as const) {
    await mockBundleCatalog(page, country, active);
    await mount(page, `view=sell&country=${country}`);
    await expect(page.getByRole("heading", { name: "Where do you want to sell?" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^All Access/ })).toHaveCount(0);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.getByText("Choose a Plan", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^All Access/ })).toHaveCount(0);
  }
});

test("All Access dashboard exposes three terms and opens the payment chooser", async ({ page }) => {
  await mockBundleCatalog(page, "ET");
  await mount(page, "view=packages&country=ET");
  await page.getByRole("button", { name: /^All Access/ }).click();
  await expect(page.getByRole("button", { name: "Pay with card", exact: true })).toHaveCount(3);
  await page.getByRole("button", { name: "Pay with card", exact: true }).first().click();
  await expect(page.getByText("Review your package and choose how to pay.")).toBeVisible();
  await expect(page.getByText("$149.00").last()).toBeVisible();
});

test("post product offers all five marketplaces with My packages beside them", async ({ page }) => {
  await mount(page, "view=post");
  const chooser = page.getByRole("region", { name: "Where do you want to post?" });
  await expect(chooser.getByRole("button")).toHaveCount(5);
  await expect(page.getByText("INTERNATIONAL_B2B content")).toHaveCount(0);
  await expect(chooser.getByRole("button", { name: /International B2B/ })).toContainText("299 posts left");
  await expect(chooser.getByRole("button", { name: /Africa Regional/ })).toContainText("299 posts left");
  await expect(chooser.getByRole("button", { name: /Global Market/ })).toContainText("Package required");
  await expect(chooser.getByRole("button", { name: /Local B2B Wholesale/ })).toContainText("Package required");
  await expect(chooser.getByRole("button", { name: /Local Market/ })).toContainText("7 posts left");

  const panel = page.getByRole("region", { name: "My packages" });
  await expect(panel.getByRole("button", { pressed: false })).toHaveCount(5);
  await expect(panel.getByRole("progressbar", { name: "International B2B listings used" })).toHaveAttribute("aria-valuenow", "2");
  // Each marketplace has its own post limit; nothing is shared.
  await expect(panel.getByText(/^Shared with/)).toHaveCount(0);
  await expect(panel.getByText("Expires Nov 13, 2026 · 31 days left").first()).toBeVisible();
  await expect(panel.getByRole("listitem").filter({ hasText: "global" })).toContainText("31 days left");
  await expect(panel.getByRole("listitem").filter({ hasText: "best" })).toContainText("7 days left");
  await expect(panel.getByRole("listitem").filter({ hasText: "Premium Export" })).toContainText("Awaiting payment");
  await expect(panel.getByRole("listitem").filter({ hasText: "Trial" })).toContainText("Ended Oct 3, 2026");
  await expect(panel.getByRole("listitem").filter({ hasText: "Africa B2B" })).toContainText("1 post");
  await expect(panel.getByText("No package yet.")).toHaveCount(2);
  await expect(panel.getByRole("link", { name: "Get a package" })).toHaveCount(2);
  // Local Market is package-based: its own posts-left bar, no shared cap note.
  await expect(panel.getByRole("progressbar", { name: "Local Market listings used" })).toHaveAttribute("aria-valuenow", "3");
  await expect(panel.getByText("Free retail ads")).toHaveCount(0);
});

test("choosing a marketplace shows its content and highlights it in My packages", async ({ page }) => {
  await mount(page, "view=post");
  const chooser = page.getByRole("region", { name: "Where do you want to post?" });
  const panel = page.getByRole("region", { name: "My packages" });

  await chooser.getByRole("button", { name: /Africa Regional/ }).click();
  await expect(page.getByText("AFRICA_B2B content")).toBeVisible();
  await expect(page.getByText(/Posting to\s*Africa Regional/)).toBeVisible();
  await expect(page).toHaveURL(/tab=africa/);
  await expect(panel.getByRole("button", { name: /Africa Regional/ })).toHaveAttribute("aria-pressed", "true");
  await expect(panel.getByText("Posting here")).toHaveCount(1);

  await panel.getByRole("button", { name: /Global Market/ }).click();
  await expect(page.getByText("GLOBAL_MARKET content")).toBeVisible();
  await expect(page).toHaveURL(/tab=global/);

  await panel.getByRole("button", { name: /Local Market/ }).click();
  await expect(page.getByText("LOCAL_SHOP content")).toBeVisible();
  await expect(page).toHaveURL(/tab=retail/);

  await panel.getByRole("button", { name: /^Local B2B/ }).click();
  await expect(page.getByText("LOCAL_B2B content")).toBeVisible();
  await expect(page).toHaveURL(/tab=local/);

  await page.getByRole("button", { name: "Change marketplace" }).click();
  await expect(page.getByRole("heading", { name: "Where do you want to post?" })).toBeVisible();
  await expect(page).not.toHaveURL(/tab=/);
  await expect(panel.getByText("Posting here")).toHaveCount(0);
});

test("My packages explains a used-up listing limit", async ({ page }) => {
  await mount(page, "view=post&full=1");
  const panel = page.getByRole("region", { name: "My packages" });
  await expect(panel.getByText(/All posts used/).first()).toBeVisible();
  // Used posts are spent: the fix is a bigger package, never archiving.
  await expect(panel.getByText(/Deleting posts doesn.t give them back/).first()).toBeVisible();
  await expect(panel.getByRole("link", { name: "Upgrade or buy more posts" }).first()).toHaveAttribute("href", "/mydashboard/seller/packages?companyId=company-1");
  await expect(panel.getByRole("link", { name: "Archive a listing" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Where do you want to post?" }).getByRole("button", { name: /International B2B/ })).toContainText("Listing limit reached");
});

test("post product reloads package counts after a post changes", async ({ page }) => {
  await mount(page, "view=refresh");
  // Re-dispatch until the effect has attached its listener.
  await expect.poll(async () => {
    await page.evaluate(() => window.dispatchEvent(new Event("seller-packages:changed")));
    return windowValue(page, "__refreshed");
  }).toBeGreaterThanOrEqual(1);
});

test("seller mode opens the seller dashboard directly for an existing seller", async ({ page }) => {
  await page.route("**/api/user/seller-status", route => route.fulfill({ json: { hasCompany: true } }));
  await page.route("**/api/packages/me", route => route.fulfill({ json: { subscriptions: [] } }));
  await page.route("**/api/new-pkgcontroller**", route => route.fulfill({ json: { packages: [] } }));
  await page.addInitScript(() => localStorage.setItem("trade_et_seller_package_cart", JSON.stringify([{ planId: "stale" }])));
  await mount(page, "view=modal");

  await expect.poll(() => windowValue(page, "__pushed")).toEqual(["/mydashboard/seller?tab=international"]);
  expect(await windowValue(page, "__closed")).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem("trade_et_seller_package_cart"))).toBeNull();
  await expect(page.getByText("Choose a Plan")).toHaveCount(0);
});

test("seller mode keeps the market and plan journey for a user without a company", async ({ page }) => {
  await page.route("**/api/user/seller-status", route => route.fulfill({ json: { hasCompany: false } }));
  await page.route("**/api/packages/me", route => route.fulfill({ json: { subscriptions: [] } }));
  await page.route("**/api/new-pkgcontroller**", route => route.fulfill({ json: { packages: [] } }));
  await mount(page, "view=modal");

  await expect(page.getByRole("heading", { name: "Where do you want to sell?" })).toBeVisible();
  expect(await windowValue(page, "__pushed")).toBeUndefined();
});

// The "How will you use TradeEthiopia?" role step is no longer shown: every
// account can buy and selling starts from Sell. Kept for the retired component.
test.skip("a new account chooses Buyer or Supplier; Supplier continues into the package journey", async ({ page }) => {
  const roles: string[] = [];
  await page.route("**/api/user/select-role", async route => {
    roles.push(route.request().postDataJSON().role);
    await route.fulfill({ json: { success: true } });
  });
  await page.route("**/api/user/seller-status", route => route.fulfill({ json: { hasCompany: false } }));
  await page.route("**/api/packages/me", route => route.fulfill({ json: { subscriptions: [] } }));
  await page.route("**/api/new-pkgcontroller**", route => route.fulfill({ json: { packages: [] } }));
  await mount(page, "view=role");

  await expect(page.getByRole("heading", { name: /How will you use/ })).toBeVisible();
  await page.getByRole("button", { name: /Register My Business/ }).click();
  await expect(page.getByRole("heading", { name: "Where do you want to sell?" })).toBeVisible();
  expect(roles).toEqual(["SUPPLIER"]);
});

test.skip("choosing Buyer saves the role and reopens the dashboard resolver", async ({ page }) => {
  await page.route("**/api/user/select-role", route => route.fulfill({ json: { success: true } }));
  await mount(page, "view=role");

  await page.getByRole("button", { name: /Continue as Buyer/ }).click();
  await expect.poll(() => windowValue(page, "__replaced")).toEqual(["/mydashboard"]);
});

test("company form uses the 3 main-branch sections and opens the seller dashboard", async ({ page }) => {
  let created: Record<string, unknown> | null = null;
  await page.route("**/api/user/seller-status", route => route.fulfill({ json: { hasCompany: false } }));
  await page.route("**/api/onboarding/company", async route => {
    created = route.request().postDataJSON();
    await route.fulfill({ status: 201, json: { companyId: "company-1" } });
  });
  // A free package needs no payment, so business details open straight away.
  await page.addInitScript(() => {
    localStorage.setItem("trade_et_seller_package_cart", JSON.stringify([
      { marketId: "global_market", planId: "plan-free", billingPeriod: "monthly", name: "Free Starter", price: 0, currency: "USD", termMonths: 1 },
    ]));
  });
  await mount(page, "view=onboarding");

  await expect(page.getByRole("heading", { name: "Global seller setup" })).toBeVisible();
  await expect(page.getByText("Step 1 of 3")).toBeVisible();
  for (const step of ["Company Identity", "Location & Contact", "Verification"]) {
    await expect(page.getByRole("button", { name: step })).toBeVisible();
  }

  await page.getByLabel("Legal Name *").fill("Acme Trading PLC");
  await page.getByLabel("Display Name *").fill("Acme Trading");
  await page.getByLabel("TIN Number *").fill("0012345678");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Step 2 of 3")).toBeVisible();

  await page.getByLabel("City *").fill("Addis Ababa");
  await page.getByLabel("Phone *").fill("+251911000000");
  await page.getByLabel("Email *").fill("sales@acme.example");
  await page.getByRole("button", { name: "Continue" }).click();
  // Region and Address Line 1 are required, as on main.
  await expect(page.getByRole("alert")).toContainText("Region is required.");
  await page.getByLabel("Region *").fill("Addis Ababa");
  await page.getByLabel("Address Line 1 *").fill("Bole Road");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByText("Verification Documents")).toBeVisible();
  // Submitting for verification needs both documents.
  await page.getByRole("button", { name: "Create Company" }).click();
  await expect(page.getByRole("alert")).toContainText("Add your business license");
  await page.getByText("Submit for verification now", { exact: true }).click();
  await page.getByRole("button", { name: "Create Company" }).click();

  await expect.poll(() => windowValue(page, "__replaced")).toEqual(["/mydashboard/seller?tab=international"]);
  expect(created).toMatchObject({ legalName: "Acme Trading PLC", region: "Addis Ababa", addressLine1: "Bole Road", submitForVerification: false });
});

test("documents can be finished later: the missing one is named and completing it sends them for review", async ({ page }) => {
  const doc = (id: string, type: string) => ({
    id, type, fileUrl: `https://files.test/${id}.pdf`, originalFileName: `${id}.pdf`, mimeType: "application/pdf",
    status: "NOT_SUBMITTED", issueDate: null, expiryDate: null, createdAt: "2026-10-29T10:00:00.000Z",
  });
  let submitted: Record<string, unknown> | null = null;
  await page.route("**/api/company/documents**", async route => {
    const method = route.request().method();
    if (method === "GET") {
      return route.fulfill({ json: { documents: [doc("license", "TRADE_LICENSE")], verification: { status: "NOT_SUBMITTED", rejectionReason: null } } });
    }
    if (method === "POST") return route.fulfill({ status: 201, json: { document: doc("tin", "TIN_CERTIFICATE") } });
    submitted = route.request().postDataJSON();
    return route.fulfill({ json: { success: true, status: "IN_REVIEW" } });
  });
  await page.route("**/api/upload", route => route.fulfill({ json: { url: "https://files.test/tin.pdf" } }));
  await mount(page, "view=documents");

  await expect(page.getByText("Add your TIN Certificate")).toBeVisible();
  const chooser = page.waitForEvent("filechooser");
  await page.locator("div", { hasText: /^TIN Certificate/ }).getByRole("button", { name: "Upload" }).first().click();
  await (await chooser).setFiles({ name: "tin.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });

  // The pair is complete: sent for review with no extra step, and selling is never blocked.
  await expect.poll(() => submitted).toEqual({ companyId: "company-1", action: "submit" });
  await expect(page.getByText("Documents under review")).toBeVisible();
});
