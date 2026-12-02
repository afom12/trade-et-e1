import { expect, test } from "@playwright/test";
import { useSignedInNewSeller } from "./helpers/seller-markets";

test("Contact supplier reopens with the same item after signing in from it", async ({ page }) => {
  // Back from sign-in: signed in, with the contact remembered for this page.
  await useSignedInNewSeller(page);
  await page.addInitScript(() => {
    window.sessionStorage.setItem("trade_et_pending_contact", JSON.stringify({
      path: "/marketplace/b2b/products",
      savedAt: Date.now(),
      contact: { defaultItemRequested: "Arabica coffee beans", source: "PRODUCT_INQUIRY", track: "international_b2b" },
    }));
  });
  await page.goto("/marketplace/b2b/products", { waitUntil: "domcontentloaded" });

  await expect(page.getByRole("alertdialog", { name: "What Item or Service Do You Need?" })).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("#itemRequested")).toHaveValue("Arabica coffee beans");
  // Used once: it does not come back on reload.
  expect(await page.evaluate(() => window.sessionStorage.getItem("trade_et_pending_contact"))).toBeNull();
});
