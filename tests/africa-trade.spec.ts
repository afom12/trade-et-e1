import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { expect, test, type APIRequestContext } from "@playwright/test";
import prisma from "@/lib/prisma";

/**
 * Africa Trade end-to-end checks against the isolated test database
 * (validated before anything runs). Fixtures use a unique suffix and are left
 * in place; nothing pre-existing is modified or deleted.
 *
 * Run with email delivery disabled:
 *   EMAIL_DELIVERY=disabled npx playwright test tests/africa-trade.spec.ts --project=chromium
 */

test.beforeAll(() => {
  execFileSync(process.execPath, ["scripts/validate-test-database.mjs"]);
});

const BASE = { baseURL: "http://127.0.0.1:3001", extraHTTPHeaders: { Origin: "http://127.0.0.1:3001" } };
const PASSWORD = "AfricaTrade123!";

async function signup(client: APIRequestContext, email: string, name: string) {
  const response = await client.post("/api/auth/sign-up/email", { data: { email, name, password: PASSWORD } });
  expect(response.ok(), `sign-up ${email}`).toBeTruthy();
  return prisma.user.findUniqueOrThrow({ where: { email } });
}

test("Africa Trade: visibility, honest inquiry routing, contact policy and admin safety", async ({ playwright }) => {
  test.setTimeout(240_000);
  const suffix = randomUUID().slice(0, 8);
  const anonymous = await playwright.request.newContext(BASE);
  const buyer = await playwright.request.newContext(BASE);
  const supplierOwner = await playwright.request.newContext(BASE);
  const admin = await playwright.request.newContext(BASE);

  try {
    const buyerUser = await signup(buyer, `at-buyer-${suffix}@example.com`, "Ada Buyer");
    const ownerUser = await signup(supplierOwner, `at-owner-${suffix}@example.com`, "Kofi Supplier");
    const adminUser = await signup(admin, `at-admin-${suffix}@example.com`, "Africa Admin");
    await prisma.user.update({ where: { id: adminUser.id }, data: { role: "admin" } });
    expect((await admin.post("/api/auth/sign-in/email", { data: { email: adminUser.email, password: PASSWORD } })).ok()).toBeTruthy();

    const supplier = await prisma.company.create({
      data: {
        legalName: `Ashanti Test Cocoa ${suffix}`,
        displayName: `Ashanti Test Cocoa ${suffix}`,
        businessTrack: "international_b2b",
        countryCode: "GH",
        phone: "+233 24 123 4567",
        email: `sales-${suffix}@example.com`,
        status: "VERIFIED",
        members: { create: { userId: ownerUser.id, role: "OWNER", status: "ACTIVE" } },
        verification: { create: { status: "APPROVED", reviewedAt: new Date() } },
      },
    });
    const otherCompany = await prisma.company.create({
      data: { legalName: `Other ${suffix}`, displayName: `Other ${suffix}`, businessTrack: "international_b2b", status: "VERIFIED" },
    });

    const linked = await prisma.africaProduct.create({
      data: {
        title: `Grade A cocoa beans ${suffix}`, price: "2.45 USD / kg", priceAmount: "2.45", currency: "USD", priceUnit: "kg",
        category: "Agriculture", country: "Ghana", countryCode: "gh", image: "", seller: "", status: "APPROVED", companyId: supplier.id,
        incoterms: ["FOB", "CIF"], availability: "IN_STOCK",
      },
    });
    const unlinked = await prisma.africaProduct.create({
      data: { title: `Shea butter ${suffix}`, price: "", category: "Agriculture", country: "Ghana", countryCode: "gh", image: "", seller: "Tamale Co-op", status: "APPROVED" },
    });
    const pending = await prisma.africaProduct.create({
      data: { title: `Pending listing ${suffix}`, price: "", category: "Agriculture", country: "Kenya", countryCode: "ke", image: "", seller: "X", status: "PENDING" },
    });
    const demo = await prisma.africaProduct.create({
      data: { legacyId: `africa-seed-test-${suffix}`, title: `Demo row ${suffix}`, price: "ETB 1", category: "Agriculture", country: "Kenya", countryCode: "ke", image: "", seller: `Fake Real Company Qwzvelt ${suffix}`, status: "APPROVED" },
    });

    // ── Visibility (audit C2, H2) ────────────────────────────────────────
    expect((await anonymous.get(`/marketplace/africa/product/${linked.id}`)).status()).toBe(200);
    // Non-public rows render the not-found page. The HTTP status can be 200
    // because app/(main)/marketplace/loading.tsx streams the response before
    // notFound() runs; Next marks the page noindex. What matters: no content.
    const pendingPage = await (await anonymous.get(`/marketplace/africa/product/${pending.id}`)).text();
    expect(pendingPage).not.toContain(pending.title);
    expect(pendingPage).toContain('<meta name="robots" content="noindex"/>');

    // Original sample rows are visible (owner decision) but labelled, without
    // their stored seller name, and not indexed by search engines.
    const samplePage = await (await anonymous.get(`/marketplace/africa/product/${demo.id}`)).text();
    expect(samplePage).toContain(demo.title);
    expect(samplePage).toContain("This is a sample listing");
    expect(samplePage).not.toContain(`Fake Real Company ${suffix}`);
    expect(samplePage).toContain('<meta name="robots" content="noindex, follow"/>');
    const sync = await (await anonymous.get(`/api/marketplace/africa/sync?id=${demo.id}`)).json();
    expect(sync.products[0]).toMatchObject({ id: demo.id, isSample: true, seller: "" });
    // Search a word that exists only in the hidden seller name (the suffix is also in the title).
    const sampleSearch = await (await anonymous.get(`/marketplace/africa/products?q=Qwzvelt`)).text();
    expect(sampleSearch).not.toContain(demo.title);
    const syncLinked = await (await anonymous.get(`/api/marketplace/africa/sync?id=${linked.id}`)).json();
    expect(syncLinked.products[0]?.id).toBe(linked.id);
    expect(syncLinked.products[0]).not.toHaveProperty("productUrl");

    // Catalogue: search + country together, junk page param, no fabricated ratings.
    const catalog = await anonymous.get(`/marketplace/africa/products?q=${encodeURIComponent(`cocoa beans ${suffix}`)}&country=gh&page=abc`);
    expect(catalog.status()).toBe(200);
    const html = await catalog.text();
    expect(html).toContain(`Grade A cocoa beans ${suffix}`);
    expect(html).not.toContain(`Shea butter ${suffix}`);
    // The old fabricated trust phrases must be gone (a bare "4.8" also occurs in SVG icon paths).
    expect(html).not.toMatch(/Gold Verified|Bureau Veritas|Yrs Verified|Top Rated|Most Reviewed/);

    // ── Contact policy (audit C4) ───────────────────────────────────────
    const anonContact = await (await anonymous.get(`/api/africa-trade/listings/${linked.id}/contact?source=catalog`)).json();
    expect(anonContact.channel).toEqual({ kind: "SUPPLIER_INBOX", supplierName: supplier.displayName });
    expect(anonContact.direct).toBeNull();
    const deskContact = await (await anonymous.get(`/api/africa-trade/listings/${unlinked.id}/contact?source=catalog`)).json();
    expect(deskContact.channel).toEqual({ kind: "TRADE_DESK" });
    expect((await anonymous.get(`/api/africa-trade/listings/${pending.id}/contact?source=catalog`)).status()).toBe(404);

    await prisma.supplierAccessGrant.create({ data: { userId: buyerUser.id, companyId: supplier.id } });
    const grantedContact = await (await buyer.get(`/api/africa-trade/listings/${linked.id}/contact?source=catalog`)).json();
    expect(grantedContact.direct.phone).toBe("+233 24 123 4567");
    expect(grantedContact.direct.whatsappUrl).toBe("https://wa.me/233241234567");

    // ── Inquiries (audit C3, C4, H1) ─────────────────────────────────────
    const inquiry = {
      listingId: linked.id, listingSource: "catalog", quantity: 1500, unit: "kg", incoterm: "CIF", destinationCountry: "ng",
      message: "Please quote CIF Lagos for 1.5 t, jute bags.", phone: "+234 803 123 4567",
    };
    expect((await anonymous.post("/api/africa-trade/inquiries", { data: inquiry })).status()).toBe(401);

    const sent = await buyer.post("/api/africa-trade/inquiries", { data: inquiry });
    expect(sent.status()).toBe(201);
    const sentBody = await sent.json();
    expect(sentBody.delivery).toEqual({ channel: "SUPPLIER_INBOX", supplierName: supplier.displayName });
    const lead = await prisma.lead.findUniqueOrThrow({ where: { id: sentBody.leadId } });
    expect(lead).toMatchObject({
      africaProductId: linked.id, targetCompanyId: supplier.id, marketplace: "AFRICA_TRADE",
      track: "international_b2b", quantityUnit: "kg", incoterm: "CIF", destinationCountry: "NG", requestedAmount: "1,500 kg",
    });

    // Duplicate protection: same buyer + listing reuses the open lead.
    const again = await (await buyer.post("/api/africa-trade/inquiries", { data: { ...inquiry, quantity: 2000 } })).json();
    expect(again.reusedConversation).toBe(true);
    expect(again.leadId).toBe(sentBody.leadId);
    expect(await prisma.lead.count({ where: { userId: buyerUser.id, africaProductId: linked.id } })).toBe(1);

    // Unlinked listing: honestly routed to the trade desk.
    const desk = await (await buyer.post("/api/africa-trade/inquiries", { data: { ...inquiry, listingId: unlinked.id } })).json();
    expect(desk.delivery).toEqual({ channel: "TRADE_DESK" });
    expect((await prisma.lead.findUniqueOrThrow({ where: { id: desk.leadId } })).targetCompanyId).toBeNull();

    // Invalid input is rejected with a field, not swallowed.
    const bad = await buyer.post("/api/africa-trade/inquiries", { data: { ...inquiry, phone: "N/A" } });
    expect(bad.status()).toBe(400);
    expect((await bad.json()).field).toBe("phone");
    expect((await buyer.post("/api/africa-trade/inquiries", { data: { ...inquiry, listingId: pending.id } })).status()).toBe(404);

    // Suppliers cannot inquire about their own listing.
    const own = await supplierOwner.post("/api/africa-trade/inquiries", { data: inquiry });
    expect(own.status()).toBe(400);
    expect((await own.json()).code).toBe("OWN_LISTING");

    // Impersonation: requesterCompanyId must be the buyer's own company.
    const spoof = await buyer.post("/api/leads", {
      data: { name: "Ada", phone: "+2348031234567", itemRequested: "Cocoa", requestedAmount: "1 t", requesterCompanyId: otherCompany.id },
    });
    expect(spoof.status()).toBe(403);
    expect((await spoof.json()).code).toBe("NOT_COMPANY_MEMBER");

    // The buyer's quotes page lists the inquiry; it is private.
    // Signed out: redirected to sign-in (streamed as a meta refresh under the
    // marketplace loading boundary) and no inquiry data in the response.
    const anonQuotes = await (await anonymous.get("/marketplace/africa/my-quotes", { maxRedirects: 0 })).text();
    expect(anonQuotes).toContain("NEXT_REDIRECT;replace;/sign-in?callbackUrl=%2Fmarketplace%2Fafrica%2Fmy-quotes");
    expect(anonQuotes).not.toContain(`Grade A cocoa beans ${suffix}`);
    const quotesPage = await buyer.get("/marketplace/africa/my-quotes");
    expect(quotesPage.status()).toBe(200);
    expect(await quotesPage.text()).toContain(`Grade A cocoa beans ${suffix}`);

    // ── Admin safety (audit H4) ──────────────────────────────────────────
    expect((await buyer.post("/api/admin/africa-products", { data: { title: "x", category: "Agriculture", country: "Ghana", seller: "x" } })).status()).toBe(403);
    const badCountry = await admin.post("/api/admin/africa-products", { data: { title: "Unknown country", category: "Agriculture", country: "Narnia", seller: "x" } });
    expect(badCountry.status()).toBe(400);
    const created = await admin.post("/api/admin/africa-products", {
      data: { title: `Admin listing ${suffix}`, category: "Agriculture", country: "Kenya", companyId: supplier.id, hsCode: "0902.30", incoterms: ["FOB"] },
    });
    expect(created.status()).toBe(201);
    const createdBody = await created.json();
    expect(createdBody.product).toMatchObject({ countryCode: "ke", country: "Kenya", status: "PENDING", companyId: supplier.id, hsCode: "0902.30" });

    const archived = await admin.delete(`/api/admin/africa-products?id=${createdBody.product.id}`);
    expect(archived.status()).toBe(200);
    expect((await prisma.africaProduct.findUniqueOrThrow({ where: { id: createdBody.product.id } })).status).toBe("ARCHIVED");

    // Admins see sample rows flagged as such.
    const adminList = await (await admin.get(`/api/admin/africa-products?status=ALL&search=${encodeURIComponent(`Demo row ${suffix}`)}`)).json();
    expect(adminList.products[0]).toMatchObject({ id: demo.id, isDemo: true });
  } finally {
    await anonymous.dispose();
    await buyer.dispose();
    await supplierOwner.dispose();
    await admin.dispose();
  }
});

test("Africa Trade discovery: typo suggestions, load-more pages, comparison", async ({ playwright }) => {
  test.setTimeout(180_000);
  const anonymous = await playwright.request.newContext(BASE);
  try {
    // Autocomplete tolerates typos and only suggests real, public listings.
    const suggest = await anonymous.get(`/api/africa-trade/search/suggest?q=${encodeURIComponent("shea buter")}`);
    expect(suggest.status()).toBe(200);
    const suggestions = await suggest.json();
    expect(suggestions.products.length).toBeGreaterThan(0);
    expect(suggestions.products.every((product: { title: string }) => /shea/i.test(product.title))).toBe(true);
    expect((await (await anonymous.get("/api/africa-trade/search/suggest?q=s")).json()).products).toEqual([]);

    // "Load more" pages are stable and never overlap.
    const first = await (await anonymous.get("/api/africa-trade/listings?page=1")).json();
    const second = await (await anonymous.get("/api/africa-trade/listings?page=2")).json();
    expect(first.pageSize).toBe(12);
    expect(first.listings.length).toBe(Math.min(12, first.totalCount));
    const key = (listing: { source: string; id: string }) => `${listing.source}:${listing.id}`;
    const firstKeys = new Set(first.listings.map(key));
    expect(second.listings.some((listing: { source: string; id: string }) => firstKeys.has(key(listing)))).toBe(false);
    // Past the end: empty page, not a repeat of the last one.
    const beyond = await (await anonymous.get(`/api/africa-trade/listings?page=${first.totalPages + 1}`)).json();
    expect(beyond.listings).toEqual([]);

    // Comparison shows real facts only; missing values are labelled, never invented.
    const [a, b] = first.listings as Array<{ source: string; id: string; title: string }>;
    test.skip(!a || !b, "needs at least two public listings");
    const compare = await anonymous.get(`/marketplace/africa/compare?items=${encodeURIComponent(`${key(a)},${key(b)}`)}`);
    expect(compare.status()).toBe(200);
    const compareHtml = await compare.text();
    expect(compareHtml).toContain("Not stated");
    expect(compareHtml).not.toMatch(/Gold Verified|Top Rated|Most Reviewed/);
  } finally {
    await anonymous.dispose();
  }
});

test("Africa Trade P0: trade-desk alerts, quotation authorship, reviews, listing reports", async ({ playwright }) => {
  test.setTimeout(240_000);
  const suffix = randomUUID().slice(0, 8);
  const anonymous = await playwright.request.newContext(BASE);
  const buyer = await playwright.request.newContext(BASE);
  const admin = await playwright.request.newContext(BASE);
  const owner = await playwright.request.newContext(BASE);

  try {
    const buyerUser = await signup(buyer, `p0-buyer-${suffix}@example.com`, "Bea Buyer");
    const adminUser = await signup(admin, `p0-admin-${suffix}@example.com`, "Desk Admin");
    const ownerUser = await signup(owner, `p0-owner-${suffix}@example.com`, "Owen Owner");
    await prisma.user.update({ where: { id: adminUser.id }, data: { role: "admin" } });
    expect((await admin.post("/api/auth/sign-in/email", { data: { email: adminUser.email, password: PASSWORD } })).ok()).toBeTruthy();

    const company = await prisma.company.create({
      data: {
        legalName: `P0 Supplier ${suffix}`, displayName: `P0 Supplier ${suffix}`, businessTrack: "international_b2b", status: "VERIFIED",
        members: { create: { userId: ownerUser.id, role: "OWNER", status: "ACTIVE" } },
      },
    });
    const deskListing = await prisma.africaProduct.create({
      data: { title: `P0 sesame ${suffix}`, price: "", category: "Agriculture", country: "Ethiopia", countryCode: "et", image: "", seller: "Desk", status: "APPROVED" },
    });

    // ── D1: a trade-desk inquiry alerts admins in-app and shows in the desk queue ──
    const inquiry = {
      listingId: deskListing.id, listingSource: "catalog", quantity: 20, unit: "t", incoterm: "FOB", destinationCountry: "ae",
      message: "Please quote FOB Djibouti for 20 t.", phone: "+251 911 234 567",
    };
    const sent = await (await buyer.post("/api/africa-trade/inquiries", { data: inquiry })).json();
    expect(sent.delivery).toEqual({ channel: "TRADE_DESK" });
    await expect.poll(async () => prisma.notification.count({ where: { userId: adminUser.id, type: "LEAD_NEW", link: "/dashboard/leads?routing=desk" } }), { timeout: 15_000 }).toBe(1);
    const deskQueue = await (await admin.get("/api/admin/leads?routing=desk")).json();
    const queued = deskQueue.leads.find((lead: { id: string }) => lead.id === sent.leadId);
    expect(queued).toMatchObject({ targetCompanyId: null, africaProduct: { id: deskListing.id } });
    expect((await (await admin.get("/api/admin/pending-counts")).json()).deskInquiries).toBeGreaterThan(0);
    // A repeat inquiry reuses the conversation and does not alert again.
    await buyer.post("/api/africa-trade/inquiries", { data: { ...inquiry, quantity: 25 } });
    await new Promise((resolve) => setTimeout(resolve, 1500));
    expect(await prisma.notification.count({ where: { userId: adminUser.id, type: "LEAD_NEW", link: "/dashboard/leads?routing=desk" } })).toBe(1);

    // ── D2: only the supplier side quotes; only the buyer accepts a real quote ──
    const card = (fields: Record<string, unknown>) =>
      `<!--TRADE_ETHIOPIA_QUOTATION:${JSON.stringify({ quoteId: "Q-55555", pricePerUnit: "1.10", currency: "USD", unit: "kg", quantity: "20000", incoterm: "FOB", status: "PENDING", type: "QUOTATION", ...fields })}-->\nOFFICIAL SUPPLIER QUOTATION`;
    const replies = `/api/leads/${sent.leadId}/replies`;
    const forged = await buyer.post(replies, { data: { body: card({}) } });
    expect(forged.status()).toBe(403);
    expect((await forged.json()).code).toBe("QUOTATION_ROLE_NOT_ALLOWED");
    const fakeAccept = await buyer.post(replies, { data: { body: card({ type: "ACCEPTED_OFFER", status: "ACCEPTED", quoteId: "Q-00000" }) } });
    expect(fakeAccept.status()).toBe(409);
    expect((await admin.post(replies, { data: { body: card({}) } })).status()).toBe(201);
    expect((await admin.post(replies, { data: { body: card({ type: "ACCEPTED_OFFER", status: "ACCEPTED" }) } })).status()).toBe(403);
    expect((await buyer.post(replies, { data: { body: card({ type: "ACCEPTED_OFFER", status: "ACCEPTED" }) } })).status()).toBe(201);
    expect((await buyer.post(replies, { data: { body: "Thanks, sending the PO." } })).status()).toBe(201);

    // ── D3: reviews need an account, valid ratings, one per account, not your own company ──
    const reviews = `/api/company/${company.id}/reviews`;
    const review = { reviewerName: "Spoofed Big Company", rating: 4, comment: "Fast replies and clear quotation." };
    expect((await anonymous.post(reviews, { data: review })).status()).toBe(401);
    expect((await buyer.post(reviews, { data: { ...review, rating: 9 } })).status()).toBe(400);
    expect((await owner.post(reviews, { data: review })).status()).toBe(403);
    const posted = await buyer.post(reviews, { data: review });
    expect(posted.status()).toBe(200);
    expect((await posted.json()).review).toMatchObject({ reviewerName: "Bea Buyer", rating: 4, isVerifiedBuyer: false });
    expect((await buyer.post(reviews, { data: review })).status()).toBe(409);
    expect(await prisma.companyReview.count({ where: { companyId: company.id } })).toBe(1);

    // ── Listing reports: signed-in only, one per account, admin queue + decision ──
    const reportUrl = `/api/africa-trade/listings/${deskListing.id}/report`;
    const report = { source: "catalog", reason: "MISLEADING_INFORMATION", details: "Photo shows a different product." };
    expect((await anonymous.post(reportUrl, { data: report })).status()).toBe(401);
    expect((await buyer.post(reportUrl, { data: { source: "catalog", reason: "OTHER" } })).status()).toBe(400);
    const filed = await buyer.post(reportUrl, { data: report });
    expect(filed.status()).toBe(201);
    const { reportId } = await filed.json();
    const repeat = await buyer.post(reportUrl, { data: report });
    expect(repeat.status()).toBe(409);
    expect((await repeat.json()).code).toBe("ALREADY_REPORTED");
    expect(await prisma.notification.count({ where: { userId: adminUser.id, type: "LISTING_REPORT" } })).toBeGreaterThan(0);
    expect((await buyer.get("/api/admin/listing-reports")).status()).toBe(403);
    const open = await (await admin.get("/api/admin/listing-reports?status=OPEN")).json();
    expect(open.reports.find((item: { id: string }) => item.id === reportId)).toMatchObject({
      reasonLabel: "Misleading information", listing: { id: deskListing.id, source: "catalog" }, reporter: { id: buyerUser.id },
    });
    expect((await admin.patch("/api/admin/listing-reports", { data: { id: reportId, status: "DISMISSED", resolutionNote: "Photo matches." } })).status()).toBe(200);
    expect((await admin.patch("/api/admin/listing-reports", { data: { id: reportId, status: "ACTION_TAKEN" } })).status()).toBe(409);
    expect((await prisma.listingReport.findUniqueOrThrow({ where: { id: reportId } })).status).toBe("DISMISSED");
    // Reports on non-public listings are refused.
    const hidden = await prisma.africaProduct.create({
      data: { title: `P0 hidden ${suffix}`, price: "", category: "Agriculture", country: "Ethiopia", countryCode: "et", image: "", seller: "X" },
    });
    expect(hidden.status).toBe("PENDING"); // new default (audit DB3)
    expect((await buyer.post(`/api/africa-trade/listings/${hidden.id}/report`, { data: report })).status()).toBe(404);
  } finally {
    await anonymous.dispose();
    await buyer.dispose();
    await admin.dispose();
    await owner.dispose();
  }
});
