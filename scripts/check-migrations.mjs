#!/usr/bin/env node
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const migrationsRoot = path.resolve(process.cwd(), "prisma", "migrations");
const legacyExceptions = new Set([
  "20260228200050_beter_auth/migration.sql",
]);
const destructivePattern = /^\s*(?:DROP\s+(?:TABLE|COLUMN|SCHEMA|DATABASE)|TRUNCATE|DELETE\s+FROM)\b/gim;
const violations = [];

for (const directory of readdirSync(migrationsRoot, { withFileTypes: true })) {
  if (!directory.isDirectory()) continue;
  const relativePath = `${directory.name}/migration.sql`;
  const sqlPath = path.join(migrationsRoot, directory.name, "migration.sql");
  let sql;
  try {
    sql = readFileSync(sqlPath, "utf8");
  } catch {
    continue;
  }

  const matches = [...sql.matchAll(destructivePattern)];
  if (matches.length > 0 && !legacyExceptions.has(relativePath)) {
    violations.push(`${relativePath}: ${matches.length} destructive statement(s)`);
  }
}

if (violations.length > 0) {
  console.error("Destructive Prisma migrations are prohibited:\n" + violations.join("\n"));
  process.exit(1);
}

console.log("Migration safety check passed (one documented immutable legacy exception).")
