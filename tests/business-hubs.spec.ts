import { expect, test } from "@playwright/test";

test("routes a China hub visitor to the approved Telegram community", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/business-hubs/china");

  await expect(page.getByRole("heading", { name: "China ↔ Ethiopia Business Hub" })).toBeVisible();
  await page.getByRole("button", { name: "Guangzhou" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Clothes" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "I Need Something" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByText("CHINA ↔ ETHIOPIA COMMUNITY REQUEST")).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy request" })).toBeVisible();

  const telegramLink = page.getByRole("link", { name: /Join our Community/i });
  await expect(telegramLink).toHaveAttribute("href", "https://t.me/+1EcMSvRR7lVhMjZk");
  await expect(telegramLink).toHaveAttribute("aria-disabled", "true");

  await page.getByRole("checkbox").check();
  await expect(telegramLink).toHaveAttribute("aria-disabled", "false");
  const whatsappLink = page.getByRole("link", { name: /Support Post/i });
  await expect(whatsappLink).toHaveAttribute("aria-disabled", "false");
  await expect(whatsappLink).toHaveAttribute("href", /https:\/\/wa\.me\/251904944444\?text=/);
  await expect(whatsappLink).toHaveAttribute("href", /Guangzhou/);
  await expect(page.getByText("Guangzhou", { exact: true })).toBeVisible();
  await expect(page.getByText("Clothes", { exact: true })).toBeVisible();
});

test("requires details when an Other hub option is selected", async ({ page }) => {
  await page.goto("/business-hubs/china");
  await page.getByRole("button", { name: "Other" }).click();

  const details = page.getByRole("textbox", { name: "Enter your city or location" });
  await expect(details).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await details.fill("Hangzhou");
  await expect(page.getByRole("button", { name: "Continue" })).toBeEnabled();
});
