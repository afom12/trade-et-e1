import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { expect, test, type APIRequestContext, type BrowserContext } from "@playwright/test";
import prisma from "@/lib/prisma";
import { chooseMarkets, useSellerCountry } from "./helpers/seller-markets";

// This guard runs before fixtures write records. Tests preserve their unique
// records for audit; they never delete or reset the database.
test.beforeAll(() => { execFileSync(process.execPath, ["scripts/validate-test-database.mjs"]); });

test("new pkgcontroller: selection, admin UI, approval, snapshots, revenue and revocation", async ({ playwright, request, browser }) => {
  // Many steps, each a round trip to the (remote) test database.
  test.setTimeout(360000);
  const suffix = randomUUID();
  const baseURL = "http://127.0.0.1:3001";
  const owner = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { Origin: baseURL } });
  const admin = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { Origin: baseURL } });
  const outsider = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { Origin: baseURL } });
  let adminBrowser: BrowserContext | undefined;
  async function signup(client: APIRequestContext, label: string) {
    const email = `pkg-${label}-${suffix}@example.com`;
    const response = await client.post("/api/auth/sign-up/email", { data: { email, name: label, password: "PkgTestPassword123!" } });
    expect(response.ok(), await response.text()).toBeTruthy();
    return prisma.user.findUniqueOrThrow({ where: { email } });
  }
  try {
    const seller = await signup(owner, "owner");
    const administrator = await signup(admin, "admin");
    const outsiderUser = await signup(outsider, "outsider");
    await prisma.user.update({ where: { id: administrator.id }, data: { role: "admin" } });
    // Refresh the admin session after assigning the role.
    expect((await admin.post("/api/auth/sign-in/email", { data: { email: administrator.email, password: "PkgTestPassword123!" } })).ok()).toBeTruthy();
    const company = await prisma.company.create({ data: {
      legalName: `Pkg test ${suffix}`, displayName: "Package test company", businessTrack: "international_b2b",
      members: { create: { userId: seller.id, role: "OWNER", status: "ACTIVE" } },
    } });
    expect((await request.get("/api/admin/new-pkgcontroller/packages")).status()).toBe(401);
    expect((await owner.get("/api/admin/new-pkgcontroller/packages")).status()).toBe(403);
    expect((await admin.post("/api/admin/new-pkgcontroller/seed")).ok()).toBeTruthy();
    expect((await (await admin.post("/api/admin/new-pkgcontroller/seed")).json()).created).toBe(0);
    // The test database keeps state between runs: an interrupted run can leave the
    // standard plan this test edits, archives and restores in the archived state.
    await prisma.newPkgPlan.updateMany({ where: { slug: "local-b2b-1m", isActive: false }, data: { isActive: true } });

    adminBrowser = await browser.newContext({ storageState: await admin.storageState() });
    // First-visit page guides open a dialog over the page; they have their own
    // test (page-guides.spec.ts), so treat every guide as already seen here.
    await adminBrowser.addInitScript(() => {
      const getItem = Storage.prototype.getItem;
      Storage.prototype.getItem = function (key: string) {
        return key.startsWith("te.tour.") ? "done" : getItem.call(this, key);
      };
    });
    const adminPage = await adminBrowser.newPage();
    await adminPage.goto(`${baseURL}/dashboard/package-manager`);
    await expect(adminPage.getByRole("heading", { name: "Package Manager", exact: true })).toBeVisible();
    await expect(adminPage.locator('a[href="/dashboard/package-manager"]').last()).toHaveText("Package Manager");
    await expect(adminPage.getByRole("heading", { name: "Marketplace packages", exact: true })).toBeVisible();
    await expect(adminPage.getByRole("button", { name: "Create marketplace", exact: true })).toHaveCount(0);
    const catalogSection = adminPage.getByRole("region", { name: "Package catalog" });
    // One card per marketplace plus All Access (buttons and custom offers inside share the label suffix).
    await expect(catalogSection.locator('[data-slot="card"][aria-label$=" package"]')).toHaveCount(6, { timeout: 30_000 });
    await expect(catalogSection.locator('[aria-label="Global Market package"]')).toBeVisible();
    const allAccessCard = catalogSection.locator('[aria-label="All Access package"]');
    await expect(allAccessCard).toBeVisible();
    await expect(allAccessCard).toContainText("Monthly");
    await expect(allAccessCard).toContainText("6 months");
    await expect(allAccessCard).toContainText("Annual");
    await expect(adminPage.getByRole("heading", { name: "Additional packages", exact: true })).toHaveCount(0);
    const localCard = catalogSection.locator('[aria-label="Local B2B package"]');
    await expect(localCard).toContainText("Monthly");
    await expect(localCard).toContainText("6 months");
    await expect(localCard).toContainText("Annual");
    await localCard.getByRole("button", { name: "Edit Local B2B Monthly", exact: true }).click();
    await expect(adminPage.getByRole("dialog", { name: "Edit package", exact: true })).toBeVisible();
    // Slug and service codes are managed automatically, not typed by admins.
    await expect(adminPage.getByLabel("Slug", { exact: true })).toHaveCount(0);
    await expect(adminPage.getByRole("group", { name: "Included services", exact: true })).toHaveCount(0);
    // Standard packages keep their published billing term.
    await expect(adminPage.getByLabel("Billing term", { exact: true })).toBeDisabled();
    await adminPage.getByLabel("Maximum product listings", { exact: true }).fill("75");
    await adminPage.getByLabel("Price for the full term").fill("1500");
    await adminPage.getByRole("button", { name: "Save package" }).click();
    await expect(localCard).toContainText("1,500.00");
    await localCard.getByRole("button", { name: "Edit Local B2B Monthly", exact: true }).click();
    await expect(adminPage.getByLabel("Maximum product listings", { exact: true })).toHaveValue("75");
    await adminPage.getByRole("button", { name: "Cancel editing", exact: true }).click();
    await localCard.getByRole("button", { name: "Delete Local B2B Monthly", exact: true }).click();
    await adminPage.getByRole("alertdialog").getByRole("button", { name: "Archive package", exact: true }).click();
    await expect(localCard.getByText("Archived")).toHaveCount(0);
    await expect(localCard.getByRole("button", { name: "Delete Local B2B Monthly", exact: true })).toHaveCount(0);
    await expect(catalogSection.locator('[aria-label="Global Market package"]')).toBeVisible();
    await expect(adminPage.getByRole("heading", { name: "Additional packages", exact: true })).toHaveCount(0);
    await adminPage.getByLabel("Show archived").check();
    await expect(localCard).toContainText("Archived");
    await localCard.getByRole("button", { name: "Restore Local B2B Monthly", exact: true }).click();
    // Restore saves and reloads the catalog; allow for a remote test database.
    await expect(localCard.getByRole("button", { name: "Delete Local B2B Monthly", exact: true })).toBeVisible({ timeout: 30_000 });

    expect((await request.get("/api/admin/new-pkgcontroller/marketplaces")).status()).toBe(401);
    expect((await owner.post("/api/admin/new-pkgcontroller/marketplaces", { data: { name: "Forbidden", slug: "forbidden", description: "Forbidden section" } })).status()).toBe(403);
    expect((await admin.post("/api/admin/new-pkgcontroller/marketplaces", { data: { name: "Sixth Market", slug: "sixth-market", description: "Not allowed" } })).status()).toBe(405);
    expect((await admin.patch("/api/admin/new-pkgcontroller/marketplaces", { data: { id: "static-global-market", name: "Renamed" } })).status()).toBe(405);
    expect((await admin.delete("/api/admin/new-pkgcontroller/marketplaces?id=static-global-market")).status()).toBe(405);
    const globalCard = catalogSection.locator('[aria-label="Global Market package"]');
    await globalCard.getByRole("button", { name: "Create Global Market package", exact: true }).click();
    await expect(adminPage.getByRole("dialog", { name: "Create package", exact: true })).toBeVisible();
    await expect(adminPage.getByRole("group", { name: "Included marketplaces", exact: true }).getByLabel("Global Market", { exact: true })).toBeChecked();
    await adminPage.getByLabel("Package name", { exact: true }).fill("Custom " + suffix);
    await adminPage.getByLabel("Description", { exact: true }).fill("Global marketplace package");
    await adminPage.getByLabel("Price for the full term").fill("99");
    await expect(adminPage.getByLabel("Billing term", { exact: true }).locator("option", { hasText: "1 week" })).toHaveCount(1);
    await adminPage.getByLabel("Billing term", { exact: true }).selectOption("6");
    await adminPage.getByRole("button", { name: "Save package", exact: true }).click();
    const customCard = globalCard.getByRole("article", { name: "Custom " + suffix + " package", exact: true });
    await expect(customCard).toBeVisible();
    await expect(localCard.getByRole("article", { name: "Custom " + suffix + " package", exact: true })).toHaveCount(0);
    await expect(catalogSection.locator('[aria-label="Africa B2B package"]').getByRole("article", { name: "Custom " + suffix + " package", exact: true })).toHaveCount(0);
    await expect(customCard).toContainText("6 months");
    await expect(customCard).toContainText("Global Market");
    const globalOffers = await (await request.get("/api/new-pkgcontroller?marketplace=GLOBAL_MARKET")).json();
    expect(globalOffers.packages.some((p: { name: string }) => p.name === "Custom " + suffix)).toBe(true);
    const africaOffers = await (await request.get("/api/new-pkgcontroller?marketplace=AFRICA_B2B")).json();
    expect(africaOffers.packages.some((p: { name: string }) => p.name === "Custom " + suffix)).toBe(false);

    const sellerPage = await adminBrowser.newPage();
    await sellerPage.setViewportSize({ width: 390, height: 844 });
    // Global Market is offered to sellers based outside Ethiopia.
    await useSellerCountry(sellerPage, "KE");
    await sellerPage.goto(baseURL, { waitUntil: "domcontentloaded" });
    // The dialog loads the live catalog when it opens; wait for it before choosing plans.
    const catalogLoaded = sellerPage.waitForResponse(response => response.url().includes("/api/new-pkgcontroller?") && response.ok());
    await sellerPage.getByRole("button", { name: "Sell on TradeEthiopia" }).click();
    await catalogLoaded;
    const sellerDialog = sellerPage.getByRole("dialog", { name: "Select Market" });
    await chooseMarkets(sellerDialog, ["Global Market"]);
    await sellerDialog.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(sellerDialog.getByText("Choose a Plan", { exact: true })).toBeVisible();
    // The admin's custom Global Market package is offered alongside the standard ones.
    await expect(sellerDialog.getByText("Custom " + suffix, { exact: true })).toBeVisible();
    await expect(sellerDialog.getByRole("radio", { name: "Select Custom " + suffix + " package" })).toBeVisible();
    await sellerPage.close();

    await customCard.getByRole("button", { name: "Edit", exact: true }).click();
    await adminPage.getByLabel("Price for the full term").fill("30");
    await adminPage.getByRole("button", { name: "Save package", exact: true }).click();
    await expect(customCard).toContainText("30.00");
    await customCard.getByRole("button", { name: "Delete", exact: true }).click();
    await adminPage.getByRole("alertdialog").getByRole("button", { name: "Archive package", exact: true }).click();
    await expect(customCard).toHaveCount(0);
    await adminPage.getByLabel("Show archived").check();
    await expect(globalCard.getByRole("article", { name: "Custom " + suffix + " package", exact: true })).toContainText("Archived");
    await adminPage.getByLabel("Show archived").uncheck();
    const customCatalog = await (await request.get("/api/new-pkgcontroller?marketplace=GLOBAL_MARKET")).json();
    expect(customCatalog.packages.some((p: { name: string }) => p.name === "Custom " + suffix)).toBe(false);
    const listedCustomOffers = await (await admin.get("/api/admin/new-pkgcontroller/packages?catalog=custom")).json();
    expect(listedCustomOffers.packages.some((p: { name: string; isActive: boolean }) => p.name === "Custom " + suffix && !p.isActive)).toBe(true);
    const archivedCustom = await prisma.newPkgPlan.findFirstOrThrow({ where: { name: "Custom " + suffix } });
    expect(archivedCustom.isActive).toBe(false);

    const ids: string[] = [];
    // Unique names: the shared test database also holds earlier runs' requests,
    // and newly created admins are notified of every request still pending.
    const runTag = suffix.slice(0, 8);
    for (const [market, price, currency] of [["LOCAL_B2B", 1500, "ETB"], ["AFRICA_B2B", 49, "USD"]] as const) {
      const response = await admin.post("/api/admin/new-pkgcontroller/packages", { data: {
        slug: `${market.toLowerCase().replaceAll("_", "-")}-${suffix}`, name: `${market} test ${runTag}`, description: "Integration test plan",
        marketplaces: [market], price, currency, termMonths: 1, maxListings: 50,
        services: ["POST_PRODUCTS", "RFQ_ACCESS"],
      } });
      expect(response.status(), await response.text()).toBe(201);
      ids.push((await response.json()).package.id);
    }
    const catalog = await request.get("/api/new-pkgcontroller?marketplace=LOCAL_B2B&marketplace=AFRICA_B2B");
    expect(catalog.ok()).toBeTruthy();
    expect((await catalog.json()).packages.map((p: { id: string }) => p.id)).toEqual(expect.arrayContaining(ids));
    const data = { companyId: company.id, requestKey: randomUUID(), marketplaces: ["LOCAL_B2B", "AFRICA_B2B"], planIds: ids };
    expect((await outsider.post("/api/new-pkgcontroller/requests", { data })).status()).toBe(403);
    const responses = await Promise.all([owner.post("/api/new-pkgcontroller/requests", { data }), owner.post("/api/new-pkgcontroller/requests", { data })]);
    expect(responses.map(r => r.status()).sort()).toEqual([200, 201]);
    const subscriptions = (await responses[0].json()).subscriptions as { id: string; planId: string; price: string }[];
    expect(subscriptions).toHaveLength(2);
    expect((await owner.post("/api/new-pkgcontroller/requests", { data: { ...data, requestKey: randomUUID() } })).status()).toBe(409);
    await expect.poll(async () => prisma.notification.count({ where: {
      userId: administrator.id, type: "PACKAGE_REQUEST_PENDING", title: { contains: runTag },
    } })).toBe(2);
    await adminPage.reload();
    // A click before the reloaded page hydrates is lost; retry until the panel opens.
    const bell = adminPage.getByRole("button", { name: /^Notifications/ });
    await expect(async () => {
      if ((await bell.getAttribute("aria-expanded")) !== "true") await bell.click();
      await expect(bell).toHaveAttribute("aria-expanded", "true", { timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
    // The bell loads the feed when opened; allow for a remote test database.
    await expect(adminPage.getByRole("link", { name: new RegExp(`Package request: .*${runTag}`) })).toHaveCount(2, { timeout: 30_000 });
    await adminPage.keyboard.press("Escape");
    await expect(adminPage.getByLabel(/packages awaiting approval/).filter({ visible: true }).first()).toBeVisible();
    const accessUrl = `/api/new-pkgcontroller/access?companyId=${company.id}&marketplace=LOCAL_B2B`;
    expect((await (await owner.get(accessUrl)).json()).hasActiveSubscription).toBe(false);
    const feature = { companyId: company.id, marketplace: "LOCAL_B2B", service: "POST_PRODUCTS" };
    expect((await owner.post("/api/new-pkgcontroller/access", { data: feature })).status()).toBe(403);
    expect((await outsider.get(accessUrl)).status()).toBe(403);

    // Newly promoted admins also see requests that predate their admin role.
    const ordinaryFeed = await (await outsider.get("/api/notifications")).json();
    expect(ordinaryFeed.notifications).toHaveLength(0);
    await prisma.user.update({ where: { id: outsiderUser.id }, data: { role: "admin" } });
    expect((await outsider.post("/api/auth/sign-in/email", { data: { email: outsiderUser.email, password: "PkgTestPassword123!" } })).ok()).toBeTruthy();
    // Only this run's requests: the shared test database may hold other pending ones.
    type FeedRow = { id: string; title: string; readAt: string | null };
    const thisRun = (feed: { notifications: FeedRow[] }) => feed.notifications.filter(row => row.title.includes(runTag));
    const recoveredFeed = await (await outsider.get("/api/notifications")).json();
    expect(thisRun(recoveredFeed)).toHaveLength(2);
    expect(thisRun(recoveredFeed).filter(row => !row.readAt)).toHaveLength(2);
    const recoveredId = thisRun(recoveredFeed)[0].id;
    expect((await outsider.patch(`/api/notifications/${encodeURIComponent(recoveredId)}/read`)).ok()).toBeTruthy();
    for (let refresh = 0; refresh < 2; refresh++) {
      const feed = await (await outsider.get("/api/notifications")).json();
      expect(thisRun(feed)).toHaveLength(2);
      expect(thisRun(feed).filter(row => !row.readAt)).toHaveLength(1);
      expect(thisRun(feed).find(row => row.id === recoveredId)?.readAt).toBeTruthy();
    }

    // A catalog edit must not alter a submitted price or feature snapshot.
    expect((await admin.patch("/api/admin/new-pkgcontroller/packages", { data: { id: ids[0], changes: { price: 2000, services: ["BASIC_SUPPORT"] } } })).ok()).toBeTruthy();
    await adminPage.getByRole("button", { name: "Requests & subscriptions", exact: true }).click();
    for (const subscription of subscriptions) {
      const approval = { id: subscription.id, action: "APPROVE", paidAmount: Number(subscription.price), paidAt: new Date().toISOString(), paymentReference: `${suffix}-${subscription.id}` };
      expect((await admin.patch("/api/admin/new-pkgcontroller/subscriptions", { data: { ...approval, paidAmount: 1 } })).status()).toBe(400);
      if (subscription.planId === ids[0]) {
        const row = adminPage.getByRole("row").filter({ hasText: subscription.id });
        await row.getByRole("button", { name: "Approve", exact: true }).click();
        const dialog = adminPage.getByRole("alertdialog");
        await dialog.getByLabel("Payment reference", { exact: true }).fill(approval.paymentReference);
        // Chrome normalizes a datetime-local value with trailing zero milliseconds
        // (".530" -> ".53"), which Playwright reports as "Malformed value".
        // Step back 1 ms when needed; the time must not move past the approval.
        const receivedAt = new Date();
        if (receivedAt.getUTCMilliseconds() % 10 === 0) receivedAt.setTime(receivedAt.getTime() - 1);
        await dialog.getByLabel("Payment received at (UTC)").fill(receivedAt.toISOString().slice(0, 23));
        await dialog.getByRole("checkbox").check();
        await dialog.getByRole("button", { name: "Confirm approval" }).click();
        await expect(dialog).toBeHidden();
        await expect(adminPage.getByText("Subscription approved and access activated.")).toBeVisible();
      } else {
        const approved = await admin.patch("/api/admin/new-pkgcontroller/subscriptions", { data: approval });
        expect(approved.ok(), await approved.text()).toBeTruthy();
      }
      expect((await admin.patch("/api/admin/new-pkgcontroller/subscriptions", { data: approval })).status()).toBe(409);
    }
    expect((await (await owner.get(accessUrl)).json()).services).toContain("POST_PRODUCTS");
    expect((await owner.post("/api/new-pkgcontroller/access", { data: feature })).status()).toBe(200);
    expect((await (await owner.get(`/api/new-pkgcontroller/access?companyId=${company.id}&marketplace=INTERNATIONAL_B2B`)).json()).hasActiveSubscription).toBe(false);
    const report = await (await admin.get(`/api/admin/new-pkgcontroller/analytics?planId=${ids[0]}`)).json();
    expect(report.totalSales).toBe(1);
    expect(report.byCurrency[0].currency).toBe("ETB");
    expect(Number(report.byCurrency[0]._sum.paidAmount)).toBe(1500);
    expect(report.daily).toHaveLength(1);
    expect(report.sales[0].paidAt).toBeTruthy();
    expect((await (await admin.get(`/api/admin/new-pkgcontroller/analytics?planId=${ids[0]}&marketplace=LOCAL_B2B`)).json()).totalSales).toBe(1);
    expect((await (await admin.get(`/api/admin/new-pkgcontroller/analytics?planId=${ids[0]}&marketplace=AFRICA_B2B`)).json()).totalSales).toBe(0);
    expect((await admin.get("/api/admin/new-pkgcontroller/analytics?marketplace=MARS")).status()).toBe(400);
    const paymentsView = await (await admin.get(`/api/admin/new-pkgcontroller/analytics?planId=${ids[0]}&view=payments`)).json();
    expect(paymentsView.sales).toHaveLength(1);
    expect(paymentsView.byCurrency).toEqual([]);
    const summaryView = await (await admin.get(`/api/admin/new-pkgcontroller/analytics?planId=${ids[0]}&view=summary`)).json();
    expect(summaryView.sales).toEqual([]);
    expect(summaryView.totalSales).toBe(1);
    expect((await admin.get("/api/admin/new-pkgcontroller/analytics?view=all")).status()).toBe(400);
    await adminPage.getByRole("button", { name: "Sales & revenue", exact: true }).click();
    await expect(adminPage.getByLabel("Package", { exact: true })).toBeDisabled();
    await adminPage.getByLabel("Marketplace", { exact: true }).selectOption("LOCAL_B2B");
    await expect(adminPage.getByLabel("Package", { exact: true }).locator(`option[value="${ids[1]}"]`)).toHaveCount(0);
    await adminPage.getByLabel("Package", { exact: true }).selectOption(ids[0]);
    await adminPage.getByRole("button", { name: "Apply filters" }).click();
    await expect(adminPage.getByRole("heading", { name: "Payment history" })).toHaveCount(0);
    await adminPage.getByRole("button", { name: "Payment history", exact: true }).click();
    await expect(adminPage.getByLabel("Package", { exact: true })).toBeDisabled();
    await adminPage.getByLabel("Marketplace", { exact: true }).selectOption("LOCAL_B2B");
    await expect(adminPage.getByLabel("Package", { exact: true }).locator(`option[value="${ids[1]}"]`)).toHaveCount(0);
    await adminPage.getByLabel("Package", { exact: true }).selectOption(ids[0]);
    await adminPage.getByLabel("Currency", { exact: true }).selectOption("USD");
    await adminPage.getByRole("button", { name: "Apply filters" }).click();
    await expect(adminPage.getByText("No paid sales match these filters.")).toBeVisible();
    await adminPage.getByLabel("Currency", { exact: true }).selectOption("ETB");
    await adminPage.getByRole("button", { name: "Apply filters" }).click();
    await expect(adminPage.getByRole("heading", { name: "Payment history", exact: true }).first()).toBeVisible();
    await expect(adminPage.getByRole("row").filter({ hasText: report.sales[0].paymentReference })).toContainText("1,500.00");

    const approvals = await prisma.notification.findMany({ where: { userId: seller.id, type: "PACKAGE_APPROVED" } });
    expect(approvals).toHaveLength(2);
    expect(approvals.every(notification => notification.link === "/mydashboard/seller/packages")).toBe(true);
    // Retrying a successful decision with an idempotency key must not send another alert.
    const replay = await admin.patch("/api/admin/new-pkgcontroller/subscriptions", {
      headers: { "idempotency-key": suffix },
      data: { id: subscriptions[0].id, action: "APPROVE", paidAmount: Number(subscriptions[0].price) },
    });
    expect(replay.ok(), await replay.text()).toBeTruthy();
    expect(await prisma.notification.count({ where: { userId: seller.id, type: "PACKAGE_APPROVED" } })).toBe(2);
    expect((await admin.delete(`/api/admin/new-pkgcontroller/packages?id=${ids[0]}`)).ok()).toBeTruthy();
    expect((await (await owner.get(accessUrl)).json()).hasActiveSubscription).toBe(true);
    const localSubscription = subscriptions.find(s => s.planId === ids[0])!;
    expect((await admin.patch("/api/admin/new-pkgcontroller/subscriptions", { data: { id: localSubscription.id, action: "CANCEL", note: "Test revocation" } })).ok()).toBeTruthy();
    expect((await (await owner.get(accessUrl)).json()).hasActiveSubscription).toBe(false);
    expect((await owner.post("/api/new-pkgcontroller/access", { data: feature })).status()).toBe(403);
    expect((await (await admin.get(`/api/admin/new-pkgcontroller/analytics?planId=${ids[0]}`)).json()).totalSales).toBe(1);
    const cancelled = await prisma.notification.findFirstOrThrow({ where: { userId: seller.id, type: "PACKAGE_CANCELLED" } });
    expect(cancelled.body).toBe("Test revocation");
    expect(await prisma.newPkgEvent.count({ where: { subscriptionId: localSubscription.id } })).toBe(3);
  } finally {
    await adminBrowser?.close();
    await Promise.all([owner.dispose(), admin.dispose(), outsider.dispose()]);
  }
});
