import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import prisma from "@/lib/prisma";

test.beforeAll(() => { execFileSync(process.execPath, ["scripts/validate-test-database.mjs"]); });

const BASE = "http://127.0.0.1:3001";
const day = (n: number) => new Date(Date.now() + n * 86_400_000);

test("expiry reminders cover Package Manager packages and admin stats count them", async ({ playwright }) => {
  test.setTimeout(180000);
  const suffix = randomUUID();
  const api = await playwright.request.newContext({ baseURL: BASE, extraHTTPHeaders: { Origin: BASE } });
  const admin = await playwright.request.newContext({ baseURL: BASE, extraHTTPHeaders: { Origin: BASE } });
  try {
    const signup = async (client: typeof api, label: string) => {
      const email = `remind-${label}-${suffix}@example.com`;
      expect((await client.post("/api/auth/sign-up/email", { data: { email, name: label, password: "RemindTest123!" } })).ok()).toBeTruthy();
      return prisma.user.findUniqueOrThrow({ where: { email } });
    };
    const seller = await signup(api, "seller");
    const reviewer = await signup(admin, "admin");
    await prisma.user.update({ where: { id: reviewer.id }, data: { role: "admin" } });
    expect((await admin.post("/api/auth/sign-in/email", { data: { email: reviewer.email, password: "RemindTest123!" } })).ok()).toBeTruthy();

    const company = (label: string) => prisma.company.create({ data: {
      legalName: `Remind ${label} ${suffix}`, displayName: `Reminder ${label}`, businessTrack: "local_ecommerce",
      members: { create: { userId: seller.id, role: "OWNER", status: "ACTIVE" } },
    } });
    const expiring = await company("expiring");
    const renewed = await company("renewed");
    const plan = await prisma.newPkgPlan.create({ data: {
      slug: `remind-${suffix}`, name: "Reminder test plan", description: "Expiry reminder regression",
      marketplaces: ["LOCAL_B2B"], services: ["POST_PRODUCTS"], price: 1234, currency: "ETB", termMonths: 1, maxListings: 1,
    } });
    const subscription = (companyId: string, startDate: Date, endDate: Date) => prisma.newPkgSubscription.create({ data: {
      userId: seller.id, companyId, planId: plan.id, requestKey: randomUUID(), selectedMarketplaces: ["LOCAL_B2B"],
      status: "ACTIVE", planName: plan.name, marketplaces: ["LOCAL_B2B"], price: 1234, currency: "ETB",
      termMonths: 1, maxListings: 1, services: ["POST_PRODUCTS"], startDate, endDate,
      paymentMethod: "CHAPA", paidAmount: 1234, paidAt: day(-23), paymentReference: randomUUID(),
    } });
    // Ends in 7 days with nothing after it: due a reminder.
    const due = await subscription(expiring.id, day(-23), day(6.5));
    // Ends in 7 days but a renewal already continues it: no reminder.
    const covered = await subscription(renewed.id, day(-23), day(6.5));
    await subscription(renewed.id, day(6.5), day(36.5));

    // The cron rejects calls without the shared secret.
    expect((await api.get("/api/cron/subscription-reminders")).status()).toBe(401);
    const run = () => api.get("/api/cron/subscription-reminders", { headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` } });

    const first = await run();
    expect(first.status(), await first.text()).toBe(200);
    const body = await first.json();
    expect(body.bySystem.packageManager.checked).toBeGreaterThanOrEqual(1);

    // The due package was attempted at the 7-day milestone: either recorded as
    // sent, or (when this environment has no mail account) released for retry.
    const dueClaims = await prisma.newPkgReminderDelivery.findMany({ where: { subscriptionId: due.id } });
    if (dueClaims.length === 0) expect(body.bySystem.packageManager.failed).toBeGreaterThanOrEqual(1);
    else expect(dueClaims.map((c) => c.milestoneDays)).toEqual([7]);
    expect(await prisma.newPkgReminderDelivery.count({ where: { subscriptionId: covered.id } })).toBe(0);

    // A second run never records a second reminder for the same milestone.
    expect((await run()).status()).toBe(200);
    expect(await prisma.newPkgReminderDelivery.count({ where: { subscriptionId: due.id } })).toBeLessThanOrEqual(1);
    expect(await prisma.newPkgReminderDelivery.count({ where: { subscriptionId: covered.id } })).toBe(0);

    // Admin overview counts Package Manager packages and keeps revenue per currency.
    const stats = await admin.get("/api/admin/dashboard-stats");
    expect(stats.ok(), await stats.text()).toBeTruthy();
    const packages = (await stats.json()).packages;
    expect(packages.packageManager.activeCount).toBeGreaterThanOrEqual(3 - 1); // the scheduled renewal has not started
    expect(packages.packageManager.activeRevenueByCurrency.ETB).toBeGreaterThanOrEqual(1234 * 2);
    expect(packages.packageManager.activeByMarketplace.LOCAL_B2B).toBeGreaterThanOrEqual(2);
    expect(packages.activeCount).toBeGreaterThanOrEqual(packages.packageManager.activeCount);

    // The reminder's renew link brings a signed-out seller back after sign-in.
    const renewPath = `/mydashboard/seller/packages?companyId=${expiring.id}&marketplace=LOCAL_B2B`;
    const anonymous = await playwright.request.newContext({ baseURL: BASE });
    const redirect = await anonymous.get(renewPath, { maxRedirects: 0 });
    expect([303, 307, 308]).toContain(redirect.status());
    const location = redirect.headers()["location"] ?? "";
    expect(new URL(location, BASE).searchParams.get("callbackUrl")).toBe(renewPath);
    await anonymous.dispose();
  } finally {
    await api.dispose();
    await admin.dispose();
  }
});
