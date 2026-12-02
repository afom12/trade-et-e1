import assert from "node:assert/strict";
import test from "node:test";

import {
  AVIATION_CATEGORIES,
  AVIATION_COUNTRIES,
  AVIATION_REGIONS,
  findAviationCountry,
  parseAviationRequestType,
  resolveAviationCountryFilter,
  searchAviationCountries,
} from "../features/aviation/aviation-config";
import { businessHubConfigs } from "../features/business-hubs/hub-config";
import {
  aviationListingsHref,
  buildAviationListingWhere,
  buildAviationSearchConditions,
  parseAviationListingFilters,
} from "../features/aviation/aviation-listing-filters";
import {
  aviationListingCreateSchema,
  aviationListingUpdateSchema,
  aviationSubmissionSchema,
  detectAviationFileType,
  validateAviationFileList,
} from "../lib/validation/aviation";
import { aviationAdminNotificationEmail } from "../lib/email/templates";

const validSubmission = {
  requestType: "requirement",
  nameCompany: "Abebe Kebede, Horizon Air",
  country: "Ethiopia",
  email: "abebe@example.com",
  phone: "+251 911 234 567",
  aircraftOrService: "Boeing 737-800 wet lease",
  dealType: "ACMI",
  budgetRange: "$5M–$20M",
  requiredDate: "2026-12-01",
  message: "Six month wet lease from Addis Ababa.",
};

test("aviation hub configuration", async (t) => {
  await t.test("defines the eight category tiles with unique slugs", () => {
    assert.deepEqual(
      AVIATION_CATEGORIES.map((category) => category.slug),
      ["sale", "lease", "acmi", "charter", "cargo", "parts", "training", "partnerships"],
    );
  });

  await t.test("pre-selects the request type from the URL and falls back to requirement", () => {
    assert.equal(parseAviationRequestType("listing"), "listing");
    assert.equal(parseAviationRequestType("enquiry"), "enquiry");
    assert.equal(parseAviationRequestType("checkout"), "requirement");
    assert.equal(parseAviationRequestType(undefined), "requirement");
  });

  await t.test("maps business-hub slugs and regions to listing countries", () => {
    assert.deepEqual(resolveAviationCountryFilter("dubai-uae")?.names, ["United Arab Emirates"]);
    assert.deepEqual(resolveAviationCountryFilter("united-states")?.names, ["United States"]);
    assert.ok(resolveAviationCountryFilter("europe")?.names.includes("Germany"));
    assert.ok(resolveAviationCountryFilter("africa")?.names.includes("Ethiopia"));
    assert.equal(resolveAviationCountryFilter("  "), null);
  });
});

test("aviation submission validation", async (t) => {
  await t.test("accepts a complete submission", () => {
    const parsed = aviationSubmissionSchema.safeParse(validSubmission);
    assert.equal(parsed.success, true);
  });

  await t.test("treats blank optional fields as absent", () => {
    const parsed = aviationSubmissionSchema.parse({ ...validSubmission, budgetRange: "", requiredDate: "", message: "", listingId: "" });
    assert.equal(parsed.budgetRange, undefined);
    assert.equal(parsed.requiredDate, undefined);
    assert.equal(parsed.message, undefined);
    assert.equal(parsed.listingId, undefined);
  });

  await t.test("rejects missing required fields and bad email", () => {
    for (const field of ["nameCompany", "country", "phone", "aircraftOrService"] as const) {
      assert.equal(aviationSubmissionSchema.safeParse({ ...validSubmission, [field]: "" }).success, false, field);
    }
    assert.equal(aviationSubmissionSchema.safeParse({ ...validSubmission, email: "not-an-email" }).success, false);
  });

  await t.test("only allows the four form deal types and listed budgets", () => {
    assert.equal(aviationSubmissionSchema.safeParse({ ...validSubmission, dealType: "Service" }).success, false);
    assert.equal(aviationSubmissionSchema.safeParse({ ...validSubmission, budgetRange: "$100M" }).success, false);
  });

  await t.test("rejects malformed dates and listing ids", () => {
    assert.equal(aviationSubmissionSchema.safeParse({ ...validSubmission, requiredDate: "next week" }).success, false);
    assert.equal(aviationSubmissionSchema.safeParse({ ...validSubmission, listingId: "abc'; DROP" }).success, false);
  });
});

test("aviation document checks", async (t) => {
  await t.test("recognises PDF, JPEG and PNG signatures only", () => {
    assert.equal(detectAviationFileType(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])), "application/pdf");
    assert.equal(detectAviationFileType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
    assert.equal(detectAviationFileType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
    assert.equal(detectAviationFileType(new Uint8Array([0x4d, 0x5a, 0x90, 0x00])), null);
  });

  await t.test("enforces type, 10 MB size and five-file limits", () => {
    const pdf = { name: "spec.pdf", size: 1024, type: "application/pdf" };
    assert.equal(validateAviationFileList([pdf]), null);
    assert.match(validateAviationFileList([{ ...pdf, size: 10 * 1024 * 1024 + 1 }]) ?? "", /10 MB/);
    assert.match(validateAviationFileList([{ ...pdf, type: "application/zip" }]) ?? "", /PDF, JPG or PNG/);
    assert.match(validateAviationFileList(Array.from({ length: 6 }, () => pdf)) ?? "", /up to 5 files/);
  });
});

test("aviation listing filters", async (t) => {
  await t.test("always restricts public queries to approved listings", () => {
    assert.equal(buildAviationListingWhere({}).status, "APPROVED");
    const where = buildAviationListingWhere(parseAviationListingFilters({ category: "lease", q: "A320", deal: "lease" }));
    assert.equal(where.status, "APPROVED");
    assert.equal(where.category, "lease");
    assert.equal(where.dealType, "Lease");
    assert.ok((where.OR?.length ?? 0) >= 4);
  });

  await t.test("drops unknown categories and deal types", () => {
    const filters = parseAviationListingFilters({ category: "spaceships", deal: "barter" });
    assert.equal(filters.category, undefined);
    assert.equal(filters.deal, undefined);
  });

  await t.test("builds chip links that keep other filters", () => {
    const filters = parseAviationListingFilters({ country: "china", q: "cargo" });
    assert.equal(aviationListingsHref(filters, { category: "cargo" }), "/aviation/listings?q=cargo&category=cargo&country=China");
    assert.equal(aviationListingsHref({}, {}), "/aviation/listings");
  });
});

test("aviation admin listing validation", async (t) => {
  const listing = { title: "Airbus A320 for lease", category: "lease", country: "Ethiopia", dealType: "Lease" };

  await t.test("defaults a new admin listing to approved and blank price to on-request", () => {
    const parsed = aviationListingCreateSchema.parse({ ...listing, priceLabel: "" });
    assert.equal(parsed.status, "APPROVED");
    assert.equal(parsed.priceLabel, null);
  });

  await t.test("requires a known country and https or local image", () => {
    assert.equal(aviationListingCreateSchema.safeParse({ ...listing, country: "Atlantis" }).success, false);
    assert.equal(aviationListingCreateSchema.safeParse({ ...listing, imageUrl: "javascript:alert(1)" }).success, false);
    assert.equal(aviationListingCreateSchema.safeParse({ ...listing, imageUrl: "https://cdn.example.com/a.jpg" }).success, true);
  });

  await t.test("partial updates leave omitted fields untouched", () => {
    const parsed = aviationListingUpdateSchema.parse({ status: "ARCHIVED" });
    assert.equal(parsed.priceLabel, undefined);
    assert.equal(parsed.summary, undefined);
    assert.equal(aviationListingUpdateSchema.safeParse({}).success, false);
  });
});

test("aviation admin notification email", () => {
  const email = aviationAdminNotificationEmail({
    submissionId: "sub_1",
    requestType: "listing",
    nameCompany: "<script>alert(1)</script> Air",
    country: "Ethiopia",
    email: "owner@example.com",
    phone: "+251911000000",
    aircraftOrService: "ATR 72-600",
    dealType: "Sale",
    documents: [{ name: "spec.pdf", url: "https://cloud.appwrite.io/v1/storage/buckets/b/files/f/view?project=p" }],
    submittedAt: "2026-10-09T10:00:00.000Z",
  });
  assert.match(email.subject, /NEW AVIATION SUBMISSION/);
  assert.doesNotMatch(email.html, /<script>/);
  assert.match(email.html, /spec\.pdf/);
  assert.match(email.html, /\/dashboard\/aviation/);
});

test("aviation country list and filters", async (t) => {
  await t.test("covers every country once, each in a known region", () => {
    const names = AVIATION_COUNTRIES.map((country) => country.name);
    assert.ok(names.length >= 195, `expected the full world list, got ${names.length}`);
    assert.equal(new Set(names).size, names.length);
    const regions = new Set(AVIATION_REGIONS.map((region) => region.slug));
    assert.ok(AVIATION_COUNTRIES.every((country) => regions.has(country.region)));
    for (const region of AVIATION_REGIONS) {
      assert.ok(AVIATION_COUNTRIES.some((country) => country.region === region.slug), region.slug);
    }
  });

  await t.test("resolves every business-hub slug to a non-empty filter", () => {
    for (const hub of businessHubConfigs) {
      const filter = resolveAviationCountryFilter(hub.slug);
      assert.ok(filter && filter.names.length > 0, hub.slug);
      assert.ok(filter.names.every((name) => AVIATION_COUNTRIES.some((country) => country.name === name)), hub.slug);
    }
  });

  await t.test("accepts common aliases and is case and accent insensitive", () => {
    assert.equal(findAviationCountry("UAE")?.name, "United Arab Emirates");
    assert.equal(findAviationCountry("usa")?.name, "United States");
    assert.equal(findAviationCountry("Turkey")?.name, "Türkiye");
    assert.equal(findAviationCountry("turkiye")?.name, "Türkiye");
    assert.equal(findAviationCountry("ivory coast")?.name, "Côte d'Ivoire");
    assert.equal(findAviationCountry("KENYA")?.name, "Kenya");
    assert.deepEqual(resolveAviationCountryFilter("uk")?.names, ["United Kingdom"]);
  });

  await t.test("filters by every region label and slug", () => {
    assert.ok(resolveAviationCountryFilter("Middle East")?.names.includes("Qatar"));
    assert.ok(resolveAviationCountryFilter("middle-east")?.names.includes("Saudi Arabia"));
    assert.ok(resolveAviationCountryFilter("Asia")?.names.includes("Japan"));
    assert.ok(resolveAviationCountryFilter("Americas")?.names.includes("Canada"));
    assert.ok(resolveAviationCountryFilter("Oceania")?.names.includes("New Zealand"));
  });

  await t.test("free-text country search matches names and aliases", () => {
    assert.ok(searchAviationCountries("UAE").includes("United Arab Emirates"));
    assert.ok(searchAviationCountries("Dubai").includes("United Arab Emirates"));
    assert.ok(searchAviationCountries("niger").includes("Nigeria"));
    assert.deepEqual(searchAviationCountries("a"), []);
  });
});

test("aviation free-text search", async (t) => {
  const categoriesFor = (q: string) =>
    buildAviationSearchConditions(q).flatMap((condition) => {
      const value = condition.category as { in?: string[] } | undefined;
      return value?.in ?? [];
    });
  const countriesFor = (q: string) =>
    buildAviationSearchConditions(q).flatMap((condition) => {
      const value = condition.country as { in?: string[] } | undefined;
      return value?.in ?? [];
    });

  await t.test("matches category names, chips and slugs", () => {
    assert.deepEqual(categoriesFor("parts"), ["parts"]);
    assert.deepEqual(categoriesFor("Partnership"), ["partnerships"]);
    assert.deepEqual(categoriesFor("wet lease").sort(), ["acmi", "lease"]);
    assert.deepEqual(categoriesFor("training"), ["training"]);
  });

  await t.test("also searches title, summary, country text and deal type", () => {
    const fields = buildAviationSearchConditions("A320").map((condition) => Object.keys(condition)[0]);
    assert.deepEqual(fields.slice(0, 4), ["title", "summary", "country", "dealType"]);
  });

  await t.test("maps country aliases typed into search", () => {
    assert.ok(countriesFor("USA").includes("United States"));
    assert.ok(countriesFor("Turkey").includes("Türkiye"));
  });

  await t.test("combines search with filters and keeps the approved-only guard", () => {
    const where = buildAviationListingWhere(parseAviationListingFilters({ q: "parts", country: "Asia", deal: "Sale" }));
    assert.equal(where.status, "APPROVED");
    assert.equal(where.dealType, "Sale");
    assert.ok((where.country as { in: string[] }).in.includes("Singapore"));
    assert.ok(Array.isArray(where.OR) && where.OR.length >= 5);
  });
});
