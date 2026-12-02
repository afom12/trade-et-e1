import { defineConfig, devices } from "@playwright/test";

// Isolated browser regressions: actual components, mocked storage/API, no database writes.
export default defineConfig({
  testDir: "./tests",
  testMatch: ["product-image-upload.spec.ts", "seller-workspace-components.spec.ts"],
  workers: 1,
  timeout: 30000,
  reporter: "line",
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
