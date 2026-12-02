import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  generateB2BProductShareCaption,
  type B2BShareableProduct,
} from "../features/marketplaces/components/b2b-product-share-modal";

describe("generateB2BProductShareCaption", () => {
  it("generates a rich formatted detail caption with all product specifications", () => {
    const product: B2BShareableProduct = {
      id: "prod-1",
      title: "Specialty Washed Yirgacheffe Coffee Grade 1",
      subtitle: "High-altitude organic arabica green coffee beans",
      category: "Coffee & Agro",
      price: "$4,800 / Ton",
      moq: "1 Container (19.2 MT)",
      supplier: "Oromia Coffee Farmers Union",
      location: "Addis Ababa, Ethiopia",
      detailUrl: "/marketplace/b2b/product/prod-1",
    };

    const { caption, fullShareText, url } = generateB2BProductShareCaption(
      product,
      "https://tradethiopia.com",
    );

    assert.equal(url, "https://tradethiopia.com/marketplace/b2b/product/prod-1");

    // Caption contains product name
    assert.match(caption, /Specialty Washed Yirgacheffe Coffee Grade 1/);
    // Caption contains subtitle
    assert.match(caption, /High-altitude organic arabica green coffee beans/);
    // Caption contains price & MOQ
    assert.match(caption, /\$4,800 \/ Ton/);
    assert.match(caption, /1 Container \(19.2 MT\)/);
    // Caption contains supplier & location
    assert.match(caption, /Oromia Coffee Farmers Union/);
    assert.match(caption, /Addis Ababa, Ethiopia/);
    // Caption contains category
    assert.match(caption, /Coffee & Agro/);
    // Caption contains verification
    assert.match(caption, /TradeEthiopia Verified B2B Listing/);

    // Full share text contains both caption and link together
    assert.match(fullShareText, /Specialty Washed Yirgacheffe Coffee Grade 1/);
    assert.match(
      fullShareText,
      /https:\/\/tradethiopia\.com\/marketplace\/b2b\/product\/prod-1/,
    );
  });

  it("handles minimal product details cleanly without crashing or undefined values", () => {
    const product: B2BShareableProduct = {
      id: "prod-2",
      title: "Bulk Sesame Seeds",
      price: null,
      moq: null,
      detailUrl: "https://tradethiopia.com/marketplace/b2b/product/prod-2",
    };

    const { caption, fullShareText, url } = generateB2BProductShareCaption(product);

    assert.equal(url, "https://tradethiopia.com/marketplace/b2b/product/prod-2");
    assert.match(caption, /Bulk Sesame Seeds/);
    assert.doesNotMatch(caption, /undefined/);
    assert.doesNotMatch(caption, /null/);
    assert.match(
      fullShareText,
      /https:\/\/tradethiopia\.com\/marketplace\/b2b\/product\/prod-2/,
    );
  });
});
