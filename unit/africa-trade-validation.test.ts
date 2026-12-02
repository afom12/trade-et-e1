import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isValidContactPhone, compactPhone } from "../lib/validation/phone";
import { leadCaptureSchema } from "../lib/validation/lead";
import { demandCreateSchema } from "../lib/validation/demand";
import { africaInquirySchema, formatRequestedQuantity } from "../features/africa-trade/policy/inquiry";

describe("contact phone validation (audit C3)", () => {
  it("accepts Ethiopian numbers in local and international form", () => {
    for (const phone of ["0911223344", "0711223344", "+251911223344", "+251 911 223 344"]) {
      assert.equal(isValidContactPhone(phone), true, phone);
    }
  });

  it("accepts international E.164 numbers from across Africa and beyond", () => {
    for (const phone of ["+2348031234567", "+234 803 123 4567", "+254 712 345 678", "+27 82 123 4567", "+1 (555) 234-5678", "+44 20 7946 0958"]) {
      assert.equal(isValidContactPhone(phone), true, phone);
    }
  });

  it("rejects junk, placeholders and numbers without a country code", () => {
    for (const phone of ["N/A", "", "12345", "08031234567", "+0123456789", "+12345", "phone", "+234803123456789012"]) {
      assert.equal(isValidContactPhone(phone), false, phone);
    }
    assert.equal(isValidContactPhone(null), false);
  });

  it("compacts common separators", () => {
    assert.equal(compactPhone(" +234 (803) 123-4567 "), "+2348031234567");
  });
});

const baseLead = {
  name: "Ada Obi",
  phone: "+2348031234567",
  itemRequested: "Cocoa beans",
  requestedAmount: "500 kg",
};

describe("leadCaptureSchema", () => {
  it("accepts a Nigerian buyer's inquiry (previously rejected)", () => {
    const parsed = leadCaptureSchema.safeParse(baseLead);
    assert.equal(parsed.success, true);
  });

  it("still rejects an invalid phone with a helpful message", () => {
    // "N/A" was the old forms' fallback value; it is rejected outright.
    assert.equal(leadCaptureSchema.safeParse({ ...baseLead, phone: "N/A" }).success, false);
    const parsed = leadCaptureSchema.safeParse({ ...baseLead, phone: "08031234567" });
    assert.equal(parsed.success, false);
    assert.match(parsed.error!.issues[0].message, /international number/);
  });

  it("caps field lengths", () => {
    assert.equal(leadCaptureSchema.safeParse({ ...baseLead, notes: "x".repeat(4001) }).success, false);
    assert.equal(leadCaptureSchema.safeParse({ ...baseLead, itemRequested: "x".repeat(301) }).success, false);
  });

  it("allows at most one listing reference", () => {
    assert.equal(leadCaptureSchema.safeParse({ ...baseLead, africaProductId: "a1" }).success, true);
    assert.equal(leadCaptureSchema.safeParse({ ...baseLead, africaProductId: "a1", b2bProductId: "b1" }).success, false);
    assert.equal(leadCaptureSchema.safeParse({ ...baseLead, localProductId: "l1", b2bProductId: "b1" }).success, false);
  });

  it("validates structured trade terms", () => {
    const parsed = leadCaptureSchema.safeParse({ ...baseLead, incoterm: "FOB", destinationCountry: "ke", marketplace: "AFRICA_TRADE" });
    assert.equal(parsed.success, true);
    assert.equal(parsed.data!.destinationCountry, "KE");
    assert.equal(leadCaptureSchema.safeParse({ ...baseLead, incoterm: "FREE" }).success, false);
    assert.equal(leadCaptureSchema.safeParse({ ...baseLead, destinationCountry: "Kenya" }).success, false);
  });
});

describe("demandCreateSchema accepts international buyers", () => {
  it("accepts a Kenyan RFQ contact number", () => {
    const parsed = demandCreateSchema.safeParse({
      title: "Bulk sesame seeds",
      description: "Hulled sesame, 99.95% purity",
      quantity: "2 containers",
      contactName: "Wanjiru",
      contactPhone: "+254 712 345 678",
    });
    assert.equal(parsed.success, true);
  });
});

const baseInquiry = {
  listingId: "ck_listing_1",
  listingSource: "catalog",
  quantity: "1500",
  unit: "kg",
  message: "Please quote CIF Mombasa for 1.5 t.",
  phone: "+254712345678",
};

describe("africaInquirySchema", () => {
  it("accepts a complete inquiry and coerces the quantity", () => {
    const parsed = africaInquirySchema.safeParse({ ...baseInquiry, incoterm: "CIF", destinationCountry: "ke" });
    assert.equal(parsed.success, true);
    assert.equal(parsed.data!.quantity, 1500);
    assert.equal(parsed.data!.destinationCountry, "KE");
  });

  it("rejects bad listing ids, sources, quantities and short messages", () => {
    assert.equal(africaInquirySchema.safeParse({ ...baseInquiry, listingId: "../etc" }).success, false);
    assert.equal(africaInquirySchema.safeParse({ ...baseInquiry, listingSource: "local" }).success, false);
    assert.equal(africaInquirySchema.safeParse({ ...baseInquiry, quantity: "0" }).success, false);
    assert.equal(africaInquirySchema.safeParse({ ...baseInquiry, quantity: "-3" }).success, false);
    assert.equal(africaInquirySchema.safeParse({ ...baseInquiry, message: "hi" }).success, false);
    assert.equal(africaInquirySchema.safeParse({ ...baseInquiry, phone: "N/A" }).success, false);
  });

  it("has no field through which a client could set a price or supplier", () => {
    const parsed = africaInquirySchema.safeParse({ ...baseInquiry, targetCompanyId: "evil", price: 1 });
    assert.equal(parsed.success, true);
    assert.equal("targetCompanyId" in parsed.data!, false);
    assert.equal("price" in parsed.data!, false);
  });

  it("formats the requested quantity", () => {
    assert.equal(formatRequestedQuantity(1500, "kg"), "1,500 kg");
    assert.equal(formatRequestedQuantity(2.5, "metric ton"), "2.5 metric ton");
  });
});
