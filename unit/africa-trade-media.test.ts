import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { sampleImageFor } from "../features/africa-trade/lib/sample-image";
import { TRADE_DESK_WHATSAPP, tradeDeskWhatsAppMessage, tradeDeskWhatsAppUrl } from "../features/africa-trade/lib/whatsapp";
import { AFRICA_TRADE_CATEGORIES } from "../features/africa-trade/data/categories";

describe("sample images for listings without a photo", () => {
  it("picks a photo from the product name first", () => {
    assert.equal(sampleImageFor("Raw Organic Shea Butter", "beauty"), "/images/shea-butter.png");
    assert.equal(sampleImageFor("Grade A cocoa beans", "agriculture"), "/images/cocoa-beans.png");
    assert.equal(sampleImageFor("Kenyan AA coffee beans", "food-beverage"), "/images/spices-bundle.png");
    assert.equal(sampleImageFor("Tractor 100HP Heavy Duty", "machinery"), "/images/tractor-100hp.png");
    assert.equal(sampleImageFor("Solar-Powered Irrigation Pump", "energy"), "/images/solar-water-pump.png");
  });

  it("matches whole words only (no 'mill' inside 'millet')", () => {
    assert.notEqual(sampleImageFor("Pearl millet grain", "agriculture"), "/images/rice-milling-machine.png");
  });

  it("never uses photos that print an origin or show a brand", () => {
    const banned = ["sesame-seeds", "yirgacheffe-coffee", "natural-honey", "olive-oil", "car.png", "casual-shoes"];
    const titles = ["sesame", "coffee", "honey", "olive oil", "car", "shoes", "vehicle", "footwear"];
    for (const title of titles) {
      for (const category of AFRICA_TRADE_CATEGORIES) {
        const src = sampleImageFor(title, category.key);
        assert.ok(!banned.some((name) => src.includes(name)), `${title}/${category.key} -> ${src}`);
      }
    }
  });

  it("falls back to the category, then to a neutral trade picture", () => {
    assert.equal(sampleImageFor("Demo row 1234", "agriculture"), "/images/cocoa-beans.png");
    assert.equal(sampleImageFor("Portland cement", "construction"), "/images/b2b-logistics.png");
    assert.equal(sampleImageFor("Anything", null), "/images/b2b-logistics.png");
  });

  it("only points at images that exist in /public", () => {
    const titles = ["shea", "cocoa", "cashew", "spice", "tractor", "pump", "mill", "textile", "leather", "basket", "laptop", "phone", "sofa", "x"];
    const sources = new Set<string>();
    for (const title of titles) sources.add(sampleImageFor(title, null));
    for (const category of AFRICA_TRADE_CATEGORIES) sources.add(sampleImageFor("x", category.key));
    for (const src of sources) assert.ok(existsSync(join("public", src)), `missing file public${src}`);
  });
});

describe("WhatsApp chat with the trade desk", () => {
  it("names the product and links to it", () => {
    const message = tradeDeskWhatsAppMessage("Shea Butter", "https://example.com/marketplace/africa/product/abc");
    assert.match(message, /Shea Butter/);
    assert.match(message, /https:\/\/example\.com\/marketplace\/africa\/product\/abc/);
  });

  it("uses the platform's own trade desk number and encodes the text", () => {
    const url = tradeDeskWhatsAppUrl("Café & Co. <beans>", "/marketplace/africa/product/abc");
    assert.ok(url.startsWith(`https://wa.me/${TRADE_DESK_WHATSAPP}?text=`));
    assert.ok(!url.includes(" ") && !url.includes("<") && !url.includes("&Co"));
    assert.match(decodeURIComponent(url.split("?text=")[1]), /Café & Co\. <beans>/);
  });
});
