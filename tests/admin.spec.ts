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

        await expect(page).toHaveURL(/\/$/, { timeout: 15000 });
        // Wait for page to be fully loaded and session to be stable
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
        }).toPass({ timeout: 20000 });

        // 3. Navigate to dashboard with retry
        await expect(async () => {
            console.log(`[Admin Test] Attempting to navigate to /dashboard...`);
            await page.goto("/dashboard");
            
            const url = page.url();
            console.log(`[Admin Test] Current URL: ${url}`);
            
            // If it's not the dashboard, throw to retry
            if (!url.includes("/dashboard")) {
                throw new Error(`At ${url} instead of /dashboard. Retrying...`);
            }
            
            // Check if a dashboard-only element is visible
            await expect(page.locator("aside")).toBeVisible({ timeout: 5000 });
        }).toPass({ timeout: 40000 });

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

        await expect(page).toHaveURL(/\/$/, { timeout: 15000 });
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
            await expect(page).toHaveURL(/\/$/, { timeout: 15000 });
        }).toPass({ timeout: 15000 });
    });

    test("admin can manage users and roles", async ({ page }) => {
        // Clean up from previous test runs to prevent pagination overflow on page 1
        await prisma.userRole.deleteMany({ where: { role: { name: { startsWith: 'Content Editor' } } } });
        await prisma.role.deleteMany({ where: { name: { startsWith: 'Content Editor' } } });
        await prisma.user.deleteMany({ where: { email: { startsWith: 'user1-' } } });
        await prisma.user.deleteMany({ where: { email: { startsWith: 'user2-' } } });

        const adminEmail = `e2e-admin-roles-${Date.now()}@example.com`;
        const user1Email = `user1-${Date.now()}@example.com`;
        const user2Email = `user2-${Date.now()}@example.com`;
        const user1Name = `Test User 1 ${Date.now()}`;
        const user2Name = `Test User 2 ${Date.now()}`;
        const roleName = `Content Editor ${Date.now()}`;
        const roleCode = `EDITOR_${Date.now()}`;

        // 1. Seed regular users
        await prisma.user.createMany({
            data: [
                { id: `seed-usr-1-${Date.now()}`, name: user1Name, email: user1Email, emailVerified: true },
                { id: `seed-usr-2-${Date.now()}`, name: user2Name, email: user2Email, emailVerified: false },
            ]
        });

        // 2. Sign up and elevate to admin
        await page.goto("/sign-in");
        await page.getByText("Sign up", { exact: true }).click();
        await page.locator("#input-first-name").fill("AdminRoles");
        await page.locator("#input-last-name").fill("User");
        await page.locator("#input-email").fill(adminEmail);
        await page.locator("#input-password").fill("Password123");
        await page.locator("#input-confirm-password").fill("Password123");
        await page.getByRole("button", { name: "Create account" }).click();

        await expect(page).toHaveURL(/\/$/);
        await expect(page.getByRole("heading", { name: "Trade smarter across Ethiopia" })).toBeVisible();
        await page.waitForTimeout(2000); 

        // Elevate to admin
        await expect(async () => {
            const user = await prisma.user.findUnique({ where: { email: adminEmail } });
            if (!user) throw new Error("User not found yet in DB");
            await prisma.user.update({
                where: { email: adminEmail },
                data: { role: "admin" },
            });
        }).toPass({ timeout: 20000 });

        // 3. Navigate to /dashboard/users and check counts
        await expect(async () => {
            await page.goto("/dashboard/users");
            await expect(page).toHaveURL(/\/dashboard\/users/);
        }).toPass({ timeout: 15000 });

        // Validate top cards numbers by matching to DB
        await expect(async () => {
            const totalUsers = await prisma.user.count();
            const verifiedUsers = await prisma.user.count({ where: { emailVerified: true } });
            
            const totalCard = page.locator(".flex-row", { hasText: "Total Users" }).locator("..");
            await expect(totalCard.locator(".text-3xl")).toHaveText(String(totalUsers), { timeout: 2000 });

            const verifiedCard = page.locator(".flex-row", { hasText: "Verified Emails" }).locator("..");
            await expect(verifiedCard.locator(".text-3xl")).toHaveText(String(verifiedUsers), { timeout: 2000 });
        }).toPass({ timeout: 20000 });

        // 4. Create a role
        await page.goto("/dashboard/users/roles");
        await page.getByRole("button", { name: "Add Role" }).click();
        await page.getByLabel("Role Name").fill(roleName);
        await page.getByLabel("Role Code (optional)").fill(roleCode);
        // Create and wait for response
        const responsePromise = page.waitForResponse(resp => resp.url().includes('/api/admin/roles') && resp.status() === 201);
        await page.getByRole("button", { name: "Create", exact: true }).click();
        await responsePromise;
        
        // Wait for modal to close
        await expect(page.getByRole("dialog")).toBeHidden();

        // Verify role is on the page with retry as it depends on router.refresh()
        await expect(async () => {
             await expect(page.getByText(roleName)).toBeVisible({ timeout: 5000 });
             await expect(page.getByText(roleCode)).toBeVisible({ timeout: 5000 });
        }).toPass({ timeout: 40000 });

        // 5. Assign role to user
        await page.goto("/dashboard/users");
        
        // Wait for page to load with Test User 1
        await expect(page.getByText(user1Name)).toBeVisible();

        // Find the specific row for User 1
        const userRow = page.locator('tr', { hasText: user1Name });
        
        // Open Manage Roles with retry to handle Radix hydration
        await expect(async () => {
            await userRow.getByRole("button", { name: "Open context menu" }).click();
            await expect(page.getByRole("menuitem", { name: "Manage Roles" })).toBeVisible({ timeout: 2000 });
        }).toPass({ timeout: 15000 });
        await page.getByRole("menuitem", { name: "Manage Roles" }).click();

        await expect(page.getByRole("heading", { name: "Manage Roles" })).toBeVisible();

        // Select the new role from dropdown
        await page.getByLabel("Available Roles").selectOption({ label: `${roleName} (${roleCode})` });
        await page.getByRole("button", { name: "Add role" }).click();

        // Verify role is assigned in modal
        await expect(page.locator("p", { hasText: roleName })).toBeVisible({ timeout: 10000 });
        
        // Close modal
        await page.getByRole("button", { name: "Close assign role modal" }).click();

        // Verify role assigned in table
        await expect(userRow.getByText(roleCode)).toBeVisible();

        // 6. Remove the role
        await expect(async () => {
            await userRow.getByRole("button", { name: "Open context menu" }).click();
            await expect(page.getByRole("menuitem", { name: "Manage Roles" })).toBeVisible({ timeout: 2000 });
        }).toPass({ timeout: 15000 });
        await page.getByRole("menuitem", { name: "Manage Roles" }).click();

        await expect(page.getByRole("heading", { name: "Manage Roles" })).toBeVisible();
        
        // Find the remove button for this specific role in the modal
        const roleCard = page.locator(".border-slate-200", { hasText: roleName });
        await roleCard.getByRole("button", { name: "Remove" }).click();

        // Verify it was removed
        await expect(page.getByText("No roles assigned yet.")).toBeVisible({ timeout: 10000 });

        // Close modal
        await page.getByRole("button", { name: "Close assign role modal" }).click();

        // Verify in table
        await expect(userRow.getByText("No role")).toBeVisible();
    });
});
