import assert from "node:assert/strict";
import test from "node:test";

import { getAppwritePreviewUrl, isAppwriteImage } from "../lib/image-delivery";

test("homepage image delivery", async (t) => {
  await t.test("converts Appwrite file views into bounded cached previews", () => {
    const source =
      "https://cloud.appwrite.io/v1/storage/buckets/catalog/files/coffee/view?project=trade";
    const preview = new URL(getAppwritePreviewUrl(source, 640, 75));

    assert.equal(preview.pathname, "/v1/storage/buckets/catalog/files/coffee/preview");
    assert.equal(preview.searchParams.get("project"), "trade");
    assert.equal(preview.searchParams.get("width"), "640");
    assert.equal(preview.searchParams.get("quality"), "75");
    assert.equal(preview.searchParams.get("output"), "webp");
  });

  await t.test("leaves non-Appwrite and malformed sources unchanged", () => {
    assert.equal(getAppwritePreviewUrl("/images/product.webp", 640), "/images/product.webp");
    assert.equal(getAppwritePreviewUrl("not a URL", 640), "not a URL");
    assert.equal(isAppwriteImage("/images/product.webp"), false);
  });
});
