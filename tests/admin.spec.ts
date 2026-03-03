import { expect, test } from "@playwright/test";
import { PrismaClient } from "../app/generated/prisma/client";

const prisma = new PrismaClient();

test.describe("Admin Dashboard", () => {
    // No global afterEach that deletes everything. 
    // We'll handle specific cleanup if needed, but unique emails should be enough for isolation.
    // However, to keep the DB clean, we can delete the specific user.

    test("admin can access dashboard and sidebar works", async ({ page }) => {
        const adminEmail = `e2e-admin-${Date.now()}@example.com`;
        const password = "AdminPassword123";

        // 1. Sign up
        await page.goto("/sign-in");
        await page.getByText("Sign up", { exact: true }).click();
        
        await page.locator("#input-first-name").fill("Admin");
        await page.locator("#input-last-name").fill("User");
        await page.locator("#input-email").fill(adminEmail);
        await page.locator("#input-password").fill(password);
        await page.locator("#input-confirm-password").fill(password);
        await page.getByRole("button", { name: "Create account" }).click();

        await expect(page).toHaveURL(/\//);
        // Wait for page to be fully loaded and session to be stable
        await expect(page.getByText("Trade smarter")).toBeVisible();
        await page.waitForTimeout(2000); 
        
        // Verify session cookie exists
        const cookies = await page.context().cookies();
        console.log(`[Admin Test] Cookies present: ${cookies.map(c => c.name).join(", ")}`);

        // 2. Elevate to admin with retry to ensure DB consistency
        await expect(async () => {
            const user = await prisma.user.findUnique({ where: { email: adminEmail } });
            if (!user) throw new Error("User not found yet in DB");
            await prisma.user.update({
                where: { email: adminEmail },
                data: { role: "admin" },
            });
            console.log(`[Admin Test] User ${adminEmail} elevated to admin`);
        }).toPass({ timeout: 10000 });

        // 3. Navigate to dashboard
        await expect(async () => {
            console.log(`[Admin Test] Attempting to navigate to /dashboard...`);
            await page.goto("/dashboard");
            const url = page.url();
            console.log(`[Admin Test] Current URL: ${url}`);
            
            if (url.includes("/sign-in") || url === "http://127.0.0.1:3000/") {
                throw new Error(`Redirected to ${url} instead of dashboard. Check server logs for session errors.`);
            }
            await expect(page).toHaveURL(/\/dashboard/);
        }).toPass({ timeout: 15000 });

        await expect(page.locator("aside")).toBeVisible();
        await expect(page.getByRole("heading", { name: "Report Analysis" })).toBeVisible(); 
    });

    test("non-admin user is redirected from dashboard", async ({ page }) => {
        const userEmail = `e2e-user-${Date.now()}@example.com`;
        
        await page.goto("/sign-in");
        await page.getByText("Sign up", { exact: true }).click();
        await page.locator("#input-first-name").fill("Normal");
        await page.locator("#input-last-name").fill("User");
        await page.locator("#input-email").fill(userEmail);
        await page.locator("#input-password").fill("Password123");
        await page.locator("#input-confirm-password").fill("Password123");
        await page.getByRole("button", { name: "Create account" }).click();

        await expect(page).toHaveURL(/\//);
        await expect(page.getByText("Trade smarter")).toBeVisible();
        await page.waitForTimeout(2000); // Wait for session to settle

        const cookies = await page.context().cookies();
        console.log(`[Non-Admin Test] Cookies present: ${cookies.map(c => c.name).join(", ")}`);

        // Try to access dashboard - should redirect to /
        await expect(async () => {
            console.log(`[Non-Admin Test] Attempting to access /dashboard...`);
            await page.goto("/dashboard");
            const url = page.url();
            console.log(`[Non-Admin Test] Current URL: ${url}`);
            
            // It should be redirected to / (root) 
            // if it goes to /sign-in, it means session was lost
            if (url.includes("/sign-in")) {
                 throw new Error("Redirected to /sign-in (session lost)");
            }
            await expect(page).toHaveURL(/\/$/);
        }).toPass({ timeout: 15000 });
    });
});
