import path from "path";
import dotenv from "dotenv";

// Load test environment if NODE_ENV is 'test'
dotenv.config({ 
  path: process.env.NODE_ENV === "test" ? path.resolve(process.cwd(), ".env.test") : path.resolve(process.cwd(), ".env"),
  override: true
});

import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  engine: "classic",
  datasource: {
    url: process.env.DATABASE_URL || env("DATABASE_URL"),
  },
});
