import fs from "fs";
import path from "path";
import dotenv from "dotenv";

// Load the same database settings the app uses. Tests use .env.test only.
// Otherwise .env is loaded first and .env.local overrides it, matching Next.js,
// so the Prisma CLI and the dev server always target the same database.
const envFiles = process.env.NODE_ENV === "test" ? [".env.test"] : [".env", ".env.local"];
for (const file of envFiles) {
  const envPath = path.resolve(process.cwd(), file);
  if (fs.existsSync(envPath)) dotenv.config({ path: envPath, override: true });
}

import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },

  datasource: {
    url: process.env.DIRECT_URL || env("DIRECT_URL"),
  },
});
