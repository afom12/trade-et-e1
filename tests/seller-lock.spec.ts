import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import prisma from "@/lib/prisma";

test.beforeAll(() => { execFileSync(process.execPath, ["scripts/validate-test-database.mjs"]); });

test("admin lock hides a seller and pauses posting and messages; unlock restores everything", async ({ playwright }) => {
  test.setTimeout(180_000);
  const suffix = randomUUID();
  const base = { baseURL: "http://127.0.0.1:3001", extraHTTPHeaders: { Origin: "http://127.0.0.1:3001" } };
  const owner = await playwright.request.newContext(base);
  const admin = await playwright.request.newContext(base);
  const buyer = await playwright.request.newContext(base);
  try {
    const signup = async (client: typeof owner, label: string) => {
      const email = `lock-${label}-${suffix}@example.com`;
      expect((await client.post("/api/auth/sign-up/email", { data: { email, name: label, password: "LockTest123!" } })).ok()).toBeTruthy();
      return prisma.user.findUniqueOrThrow({ where: { email } });
    };
    const seller = await signup(owner, "seller");
    await signup(buyer, "buyer");
    const reviewer = await signup(admin, "admin");
    await prisma.user.update({ where: { id: reviewer.id }, data: { role: "admin" } });
    expect((await admin.post("/api/auth/sign-in/email", { data: { email: reviewer.email, password: "LockTest123!" } })).ok()).toBeTruthy();

    const company = await prisma.company.create({ data: {
      legalName: `Lock ${suffix}`, displayName: "Lock test seller", businessTrack: "local_ecommerce", status: "VERIFIED",
      members: { create: { userId: seller.id, role: "OWNER", status: "ACTIVE" } },
      verification: { create: { status: "APPROVED" } },
    } });
    const listing = await prisma.localProduct.create({ data: {
      title: `Lock test listing ${suffix}`, category: "Agriculture", price: "100 ETB", image: "", contact: "+251911111111",
      companyId: company.id, userId: seller.id, status: "APPROVED",
    } });
    const listingVisible = async () => {
      const response = await buyer.get(`/api/marketplace/local/sync?id=${listing.id}`);
      const body = await response.json();
      return (body.products ?? []).some((product: { id: string }) => product.id === listing.id);
    };

    expect(await listingVisible()).toBe(true);
    expect((await buyer.get(`/api/company/${company.id}`)).status()).toBe(200);

    // A lock needs a reason the seller can read.
    expect((await admin.post(`/api/admin/companies/${company.id}/lock`, { data: { reason: "" } })).status()).toBe(400);
    expect((await owner.post(`/api/admin/companies/${company.id}/lock`, { data: { reason: "Not an admin" } })).status()).toBe(403);
    const lock = await admin.post(`/api/admin/companies/${company.id}/lock`, { data: { reason: "Trade license does not match the company name." } });
    expect(lock.ok()).toBeTruthy();

    // Hidden from the public, but nothing deleted.
    expect(await listingVisible()).toBe(false);
    const profile = await buyer.get(`/api/company/${company.id}`);
    expect(profile.status()).toBe(404);
    expect((await profile.json()).code).toBe("SELLER_LOCKED");
    expect(await prisma.localProduct.findUnique({ where: { id: listing.id } })).not.toBeNull();

    // No new inquiries reach the seller, and the seller cannot post.
    const inquiry = await buyer.post("/api/leads", { data: {
      name: "Lock Buyer", phone: "+251911222333", email: `lock-buyer-${suffix}@example.com`,
      itemRequested: "Coffee", requestedAmount: "10 bags", localProductId: listing.id,
    } });
    expect(inquiry.status()).toBe(403);
    expect((await inquiry.json()).code).toBe("SELLER_LOCKED");
    const post = await owner.post("/api/company/local-products", { data: {
      companyId: company.id, title: "Should not post", category: "Agriculture", contact: "+251911111111", marketplace: "LOCAL_B2B",
    } });
    expect(post.status()).toBe(403);

    // Re-approving documents does not lift the lock.
    expect((await admin.patch(`/api/admin/companies/${company.id}/verification-status`, { data: { status: "APPROVED" } })).status()).toBeLessThan(500);
    expect((await prisma.company.findUniqueOrThrow({ where: { id: company.id } })).status).toBe("SUSPENDED");

    // Unlock restores the status verification implies, and the listing.
    expect((await admin.delete(`/api/admin/companies/${company.id}/lock`)).ok()).toBeTruthy();
    const unlocked = await prisma.company.findUniqueOrThrow({ where: { id: company.id } });
    expect(unlocked.status).toBe("VERIFIED");
    expect(unlocked.suspensionReason).toBeNull();
    expect(await listingVisible()).toBe(true);
    expect((await buyer.get(`/api/company/${company.id}`)).status()).toBe(200);
  } finally {
    await owner.dispose();
    await admin.dispose();
    await buyer.dispose();
  }
});
