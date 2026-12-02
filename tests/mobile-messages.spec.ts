import { expect, test } from "@playwright/test";

test.describe("mobile messages navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("does not show a fabricated badge and protects the real inbox", async ({ page }) => {
    await page.goto("/");
    const messagesTab = page.getByRole("link", { name: "Messages" });
    await expect(messagesTab).toBeVisible();
    await expect(messagesTab.locator("span", { hasText: /^3$/ })).toHaveCount(0);

    await messagesTab.click();
    await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2Fmessages/);
  });

  test("opens, sends, and navigates back through a real mobile thread", async ({ page }) => {
    const createdAt = new Date().toISOString();

    await page.route("**/api/auth/get-session", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          user: { id: "buyer-1", name: "Mobile Buyer", email: "buyer@example.com" },
          session: { id: "session-1", userId: "buyer-1", expiresAt: "2099-01-01T00:00:00.000Z" },
        }),
      });
    });

    await page.route("**/api/user/conversations?summary=1", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ success: true, totalUnread: 1 }),
      });
    });

    await page.route("**/api/user/conversations", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          totalUnread: 1,
          buyerMessagingActive: true,
          selling: [],
          buying: [{
            id: "lead-mobile-1",
            itemRequested: "Organic coffee beans",
            requestedAmount: "100 kg",
            status: "IN_PROGRESS",
            track: "international_b2b",
            createdAt,
            conversationType: "BUYING",
            replyCount: 1,
            unreadCount: 1,
            counterpartyName: "Addis Coffee Export",
          }],
        }),
      });
    });

    await page.route("**/api/leads/lead-mobile-1/replies", async (route) => {
      if (route.request().method() === "POST") {
        const requestBody = route.request().postDataJSON() as { body: string };
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            reply: {
              id: "reply-mobile-2",
              authorType: "BUYER",
              body: requestBody.body,
              createdAt,
              authorUser: { id: "buyer-1", name: "Mobile Buyer" },
              authorCompany: null,
            },
          }),
        });
        return;
      }

      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          role: "BUYER",
          canReply: true,
          replies: [{
            id: "reply-mobile-1",
            authorType: "SELLER",
            body: "We can supply this quantity.",
            createdAt,
            authorUser: null,
            authorCompany: { id: "company-1", displayName: "Addis Coffee Export" },
          }],
        }),
      });
    });
    await page.route("**/api/user/conversations/lead-mobile-1", async (route) => {
      expect(route.request().method()).toBe("PATCH");
      expect(route.request().postDataJSON()).toEqual({ action: "HIDE" });
      await route.fulfill({ contentType: "application/json", body: JSON.stringify({ success: true, hidden: true }) });
    });

    await page.goto("/messages");

    const conversationList = page.getByTestId("mobile-conversation-list");
    await expect(conversationList).toBeVisible();
    await expect(page.getByTestId("mobile-active-conversation")).toBeHidden();
    await expect(page.getByPlaceholder("Search products, companies, services...")).toBeHidden();
    await expect(page.getByRole("searchbox", { name: "Search conversations" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sync conversations" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Messages" })).toBeHidden();

    await page.getByRole("button", { name: /Open conversation with Addis Coffee Export/ }).click();
    await expect(page).toHaveURL(/\/messages\?leadId=lead-mobile-1/);
    await expect(page.getByText("We can supply this quantity.")).toBeVisible();

    await page.getByRole("textbox", { name: "Message" }).fill("Please share your delivery timeline.");
    await page.getByRole("button", { name: "Send reply" }).click();
    await expect(page.getByText("Please share your delivery timeline.")).toBeVisible();

    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Remove conversation from my inbox" }).click();
    await expect(page).toHaveURL(/\/messages$/);
    await expect(page.getByText("No active conversations yet")).toBeVisible();
    await expect(page.getByRole("button", { name: /Open conversation with Addis Coffee Export/ })).toHaveCount(0);
  });
});
