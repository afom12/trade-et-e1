import { expect, test } from "@playwright/test";
import { build } from "esbuild";

let wizardScript: string;
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");

test.beforeAll(async () => {
  // Use the installed build tool to exercise the actual component without auth/DB fixtures.
  const result = await build({
    stdin: { contents: `
      import React from 'react';
      import { createRoot } from 'react-dom/client';
      import { PostProductWizard } from './features/company-dashboard/components/post-product-wizard';
      import { Toaster } from './components/ui/toaster';
      const kind = new URL(location.href).searchParams.get('kind') === 'b2b' ? 'b2b' : 'local';
      createRoot(document.getElementById('root')).render(<><PostProductWizard kind={kind} companyId="test-company" companyName="Test seller" defaultPhone="+251911111111" defaultEmail="seller@example.com" /><Toaster /></>);
    `, loader: "tsx", resolveDir: process.cwd() },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    define: { "process.env.NODE_ENV": '"development"' },
    plugins: [{
      name: "next-browser-adapters",
      setup(builder) {
        builder.onResolve({ filter: /^next\/(navigation|image)$/ }, args => ({ path: args.path, namespace: "next-adapter" }));
        builder.onLoad({ filter: /.*/, namespace: "next-adapter" }, args => ({
          contents: args.path === "next/navigation"
            ? "export const useRouter = () => ({ push() {}, refresh() {} });"
            : "import React from 'react'; export default function Image({ src, alt }) { return React.createElement('img', { src, alt }); }",
          loader: "js", resolveDir: process.cwd(),
        }));
      },
    }],
  });
  wizardScript = result.outputFiles[0].text;
});

test.beforeEach(async ({ page }, testInfo) => {
  await page.route("http://upload.test/**", route => route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' }));
  await page.goto(`http://upload.test?kind=${testInfo.title.includes("International B2B") ? "b2b" : "local"}`);
  await page.addScriptTag({ content: wizardScript });
  await page.locator("#post-product-name").fill("Test coffee");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.locator("#post-product-quantity").fill("100 kg");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
});

test("International B2B uploads its cover image and includes it in submission", async ({ page }) => {
  await page.route("**/api/upload", route => route.fulfill({ contentType: "application/json", body: JSON.stringify({ url: "http://upload.test/cover.png" }) }));
  await page.locator('input[type="file"]').setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: png });
  await expect(page.getByRole("img", { name: "Product angle 1" })).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("img", { name: "Test coffee" })).toHaveAttribute("src", "http://upload.test/cover.png");
  let cover: string | undefined;
  await page.route("**/api/company/b2b-products", route => {
    cover = route.request().postDataJSON().image;
    return route.fulfill({ contentType: "application/json", body: JSON.stringify({ product: { id: "product", status: "APPROVED" } }) });
  });
  await page.getByRole("button", { name: "Submit Product" }).click();
  await expect.poll(() => cover).toBe("http://upload.test/cover.png");
});

test("browse then drop retains both photos and submits their URLs", async ({ page }) => {
  let uploads = 0;
  await page.route("**/api/upload", route => {
    uploads++;
    return route.fulfill({ contentType: "application/json", body: JSON.stringify({ url: `http://upload.test/photo-${uploads}.png` }) });
  });
  await page.locator('input[type="file"]').setInputFiles({ name: "first.png", mimeType: "image/png", buffer: png });
  await expect(page.getByRole("img", { name: "Product angle 1" })).toBeVisible();
  // Exercise the drop callback after state changes, the stale-closure regression.
  const drop = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array([1, 2, 3])], "second.png", { type: "image/png" }));
    return transfer;
  });
  await page.locator('[aria-label="Product image uploads"]').dispatchEvent("drop", { dataTransfer: drop });
  await expect(page.getByRole("img", { name: "Product angle 2" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Product angle 1" })).toHaveAttribute("src", "http://upload.test/photo-1.png");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  let submittedImages: string[] = [];
  await page.route("**/api/company/local-products", route => {
    submittedImages = route.request().postDataJSON().images;
    return route.fulfill({ contentType: "application/json", body: JSON.stringify({ product: { id: "product", status: "APPROVED" } }) });
  });
  await page.getByRole("button", { name: "Submit Product" }).click();
  await expect.poll(() => submittedImages).toEqual(["http://upload.test/photo-1.png", "http://upload.test/photo-2.png"]);
});

test("shows the server error and lets the seller retry the same image", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/upload", route => {
    attempts++;
    return route.fulfill({ status: attempts === 1 ? 503 : 200, contentType: "application/json", body: JSON.stringify(attempts === 1 ? { error: "Image storage is busy. Wait a moment and try again." } : { url: "http://upload.test/retry.png" }) });
  });
  const file = { name: "retry.png", mimeType: "image/png", buffer: png };
  await page.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByText("Image storage is busy. Wait a moment and try again.", { exact: true })).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByRole("img", { name: "Product angle 1" })).toBeVisible();
});

test("retains completed photos when a later upload in the batch fails", async ({ page }) => {
  let uploads = 0;
  await page.route("**/api/upload", route => {
    uploads++;
    return route.fulfill({ status: uploads === 1 ? 200 : 502, contentType: "application/json", body: JSON.stringify(uploads === 1 ? { url: "http://upload.test/first.png" } : { error: "Could not connect to image storage. Please try again." }) });
  });
  await page.locator('input[type="file"]').setInputFiles([
    { name: "first.png", mimeType: "image/png", buffer: png },
    { name: "second.png", mimeType: "image/png", buffer: png },
  ]);
  await expect(page.getByText("Could not connect to image storage. Please try again.", { exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: "Product angle 1" })).toHaveAttribute("src", "http://upload.test/first.png");
  await expect(page.locator('input[type="file"]')).toBeEnabled();
});
