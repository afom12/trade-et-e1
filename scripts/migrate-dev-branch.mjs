#!/usr/bin/env node
/**
 * Applies pending migrations to the local development database branch only.
 *
 * Local development must use its own database (for example a Neon branch of
 * production) configured in .env.local. This script refuses to run unless
 * .env.local sets DATABASE_URL and DIRECT_URL to a database different from the
 * one in .env, so a local migration can never reach the shared/production
 * database by accident.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

const read = (file) => {
  const full = path.resolve(process.cwd(), file);
  return fs.existsSync(full) ? dotenv.parse(fs.readFileSync(full)) : {};
};
const shared = read(".env");
const local = read(".env.local");

const target = (value) => {
  try {
    const url = new URL(value);
    return `${url.hostname}${url.pathname}`;
  } catch {
    return null;
  }
};

for (const name of ["DATABASE_URL", "DIRECT_URL"]) {
  if (!local[name]) {
    console.error(`Refusing to migrate: ${name} is not set in .env.local. Point it at your development database branch.`);
    process.exit(1);
  }
}
const localTarget = target(local.DIRECT_URL);
if (!localTarget || target(local.DATABASE_URL)?.split("/")[1] !== localTarget.split("/")[1]) {
  console.error("Refusing to migrate: DATABASE_URL and DIRECT_URL in .env.local must be valid and use the same database.");
  process.exit(1);
}
const sharedTargets = [shared.DATABASE_URL, shared.DIRECT_URL].map(target).filter(Boolean);
const localHost = (value) => target(value)?.split("/")[0]?.replace(/-pooler(?=\.)/, "");
if ([shared.DATABASE_URL, shared.DIRECT_URL].some(value => value && localHost(value) === localHost(local.DIRECT_URL)) || sharedTargets.includes(localTarget)) {
  console.error("Refusing to migrate: .env.local points at the same database as .env (shared/production). Use a separate branch.");
  process.exit(1);
}

console.log(`Applying migrations to development branch: ${localTarget}`);
const child = spawn("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, DATABASE_URL: local.DATABASE_URL, DIRECT_URL: local.DIRECT_URL },
});
child.on("exit", (code) => process.exit(code ?? 1));
