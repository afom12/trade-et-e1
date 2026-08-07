import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getOptimizedImageUrl, getCardThumbnail, getDetailImage } from "../lib/image-url";
import { compressImage } from "../lib/image-compression";

describe("Appwrite image URL optimizer", () => {
  it("rewrites Appwrite /view URLs to /preview with default parameters", () => {
    const rawUrl = "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd";
    const optimized = getOptimizedImageUrl(rawUrl);

    assert.ok(optimized.includes("/preview?"));
    assert.ok(!optimized.includes("/view?"));
    assert.ok(optimized.includes("quality=80"));
    assert.ok(optimized.includes("output=webp"));
  });

  it("applies target width and height to Appwrite preview URLs", () => {
    const rawUrl = "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd";
    const cardThumb = getCardThumbnail(rawUrl);
    const detailImg = getDetailImage(rawUrl);

    assert.ok(cardThumb.includes("width=400"));
    assert.ok(cardThumb.includes("quality=80"));
    assert.ok(cardThumb.includes("output=webp"));

    assert.ok(detailImg.includes("width=800"));
    assert.ok(detailImg.includes("quality=85"));
    assert.ok(detailImg.includes("output=webp"));
  });

  it("leaves external non-Appwrite URLs untouched", () => {
    const unsplash = "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80";
    const jiji = "https://pictures-ethiopia.jijistatic.com/12345/item.jpg";

    assert.equal(getOptimizedImageUrl(unsplash), unsplash);
    assert.equal(getOptimizedImageUrl(jiji), jiji);
  });

  it("handles null and empty input gracefully", () => {
    assert.equal(getOptimizedImageUrl(null), "");
    assert.equal(getOptimizedImageUrl(undefined), "");
    assert.equal(getOptimizedImageUrl(""), "");
  });
});

describe("Client-side image compression fallback", () => {
  it("returns original file safely in non-browser Node test environments", async () => {
    const dummyFile = new File(["dummy content"], "test.png", { type: "image/png" });
    const result = await compressImage(dummyFile);
    assert.equal(result, dummyFile);
  });
});
