import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import prisma from "@/lib/prisma";

test.beforeAll(() => { execFileSync(process.execPath, ["scripts/validate-test-database.mjs"]); });

test("seller cannot pay twice, upgrades, posts, renews in the window and after expiry", async ({ playwright, browser }) => {
  test.setTimeout(240000);
  const suffix = randomUUID();
  const owner = await playwright.request.newContext({ baseURL: "http://127.0.0.1:3001", extraHTTPHeaders: { Origin: "http://127.0.0.1:3001" } });
  const admin = await playwright.request.newContext({ baseURL: "http://127.0.0.1:3001", extraHTTPHeaders: { Origin: "http://127.0.0.1:3001" } });
  const sellerBrowser = await browser.newContext();
  try {
    const signup = async (client: typeof owner, label: string) => {
      const email = `renew-${label}-${suffix}@example.com`;
      expect((await client.post("/api/auth/sign-up/email", { data: { email, name: label, password: "RenewTest123!" } })).ok()).toBeTruthy();
      return prisma.user.findUniqueOrThrow({ where: { email } });
    };
    const seller = await signup(owner, "seller");
    const reviewer = await signup(admin, "admin");
    await prisma.user.update({ where: { id: reviewer.id }, data: { role: "admin" } });
    expect((await admin.post("/api/auth/sign-in/email", { data: { email: reviewer.email, password: "RenewTest123!" } })).ok()).toBeTruthy();
    const company = await prisma.company.create({ data: {
      legalName: `Renew ${suffix}`, displayName: "Renewal seller", businessTrack: "local_ecommerce",
      members: { create: { userId: seller.id, role: "OWNER", status: "ACTIVE" } },
    } });
    const basic = await prisma.newPkgPlan.create({ data: {
      slug: `renew-${suffix}`, name: "Renewal test plan", description: "Purchase policy regression",
      marketplaces: ["LOCAL_B2B"], services: ["POST_PRODUCTS"], price: 1500, currency: "ETB", termMonths: 1, maxListings: 1,
    } });
    const bigger = await prisma.newPkgPlan.create({ data: {
      slug: `renew-plus-${suffix}`, name: "Renewal test plan plus", description: "Upgrade target",
      marketplaces: ["LOCAL_B2B"], services: ["POST_PRODUCTS"], price: 3000, currency: "ETB", termMonths: 1, maxListings: 2,
    } });
    const request = (planId: string) => owner.post("/api/new-pkgcontroller/requests", { data: {
      companyId: company.id, requestKey: randomUUID(), marketplaces: ["LOCAL_B2B"], planIds: [planId],
    } });
    const purchase = async (planId: string) => {
      const response = await request(planId);
      expect(response.status(), await response.text()).toBe(201);
      return (await response.json()).subscriptions[0] as { id: string; price: string | number };
    };
    // The admin confirms the bank payment for exactly what the request asks.
    const approve = async (row: { id: string; price: string | number }) => {
      const response = await admin.patch("/api/admin/new-pkgcontroller/subscriptions", { data: {
        id: row.id, action: "APPROVE", paidAmount: Number(row.price), paidAt: new Date().toISOString(), paymentReference: randomUUID(),
      } });
      expect(response.ok(), await response.text()).toBeTruthy();
    };
    const post = () => owner.post("/api/company/local-products", { data: {
      companyId: company.id, title: "Renewal product", category: "Agriculture", contact: "+251911111111",
    } });

    // A pending request does not unlock posting; approval does, up to the limit.
    const first = await purchase(basic.id);
    expect((await post()).status()).toBe(403);
    await approve(first);
    expect((await post()).status()).toBe(201);
    expect((await post()).status()).toBe(403);

    // Never pay twice: the same package is refused while it runs (outside the renewal window).
    const duplicate = await request(basic.id);
    expect(duplicate.status()).toBe(409);
    expect((await duplicate.json()).error).toMatch(/already have this package.*renew it from/i);

    // Upgrade to the bigger package, priced net of the unused-time credit.
    const upgrade = await purchase(bigger.id);
    expect(Number(upgrade.price)).toBeLessThan(3000);
    expect((await post()).status()).toBe(403);
    // Only one open payment per marketplace.
    expect((await request(bigger.id)).status()).toBe(409);

    await sellerBrowser.addCookies((await owner.storageState()).cookies);
    const page = await sellerBrowser.newPage();
    // Without a ?tab= link the page opens the seller's first allowed marketplace directly.
    await page.goto(`http://127.0.0.1:3001/mydashboard/seller/post-product?companyId=${company.id}`);
    await expect(page.getByText(/Posting to/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Where do you want to post?" })).toHaveCount(0);
    // A ?tab= link selects that marketplace.
    await page.goto(`http://127.0.0.1:3001/mydashboard/seller/post-product?companyId=${company.id}&tab=local`);
    await expect(page.getByText(/Posting to\s*Local B2B Wholesale/)).toBeVisible();
    const myPackages = page.getByRole("region", { name: "My packages" });
    await expect(myPackages.getByRole("listitem").filter({ hasText: "Awaiting payment" })).toBeVisible();
    // The current package is fully used, so the form is replaced by the limit notice.
    await expect(page.getByText(/used every post on Local B2B/)).toBeVisible();

    await approve(upgrade);
    expect((await prisma.newPkgSubscription.findUniqueOrThrow({ where: { id: first.id } })).status).toBe("REPLACED");
    await expect(myPackages.getByRole("progressbar", { name: "Local B2B listings used" })).toHaveAttribute("aria-valuemax", "2", { timeout: 30000 });
    expect((await post()).status()).toBe(201);
    expect((await post()).status()).toBe(403);

    // In the last 14 days the same package can be renewed; the new term starts when the current one ends.
    const endsSoon = new Date(Date.now() + 5 * 86_400_000);
    await prisma.newPkgSubscription.update({ where: { id: upgrade.id }, data: { endDate: endsSoon } });
    const renewal = await purchase(bigger.id);
    await approve(renewal);
    const renewed = await prisma.newPkgSubscription.findUniqueOrThrow({ where: { id: renewal.id } });
    expect(renewed.startDate?.getTime()).toBe(endsSoon.getTime());
    // A second renewal for the same term is refused.
    expect((await request(bigger.id)).status()).toBe(409);

    // Preserve the records; simulate reaching the end of every term.
    await prisma.newPkgSubscription.updateMany({
      where: { id: { in: [upgrade.id, renewal.id] } },
      data: { startDate: new Date(Date.now() - 60 * 86_400_000), endDate: new Date(Date.now() - 1000) },
    });
    expect((await post()).status()).toBe(403);
    await page.goto(`http://127.0.0.1:3001/mydashboard/seller/post-product?companyId=${company.id}&tab=local`);
    await expect(page.getByText(/Your package has expired/)).toBeVisible();

    // After expiry, buying again is a new purchase with a fresh term; earlier products stay stored.
    const fresh = await purchase(bigger.id);
    await approve(fresh);
    expect(await prisma.localProduct.count({ where: { companyId: company.id } })).toBe(2);
    expect((await post()).status()).toBe(201);
    expect((await post()).status()).toBe(201);
    expect((await post()).status()).toBe(403);
  } finally {
    await sellerBrowser.close();
    await owner.dispose();
    await admin.dispose();
  }
});
