#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

const testEnvPath = path.resolve(process.cwd(), ".env.test");
if (!fs.existsSync(testEnvPath)) {
  console.error(
    "Missing .env.test. Copy sample.env.test and point DATABASE_URL and DIRECT_URL to a dedicated test database.",
  );
  process.exit(1);
}

const testEnv = dotenv.parse(fs.readFileSync(testEnvPath));
const developmentEnvPath = path.resolve(process.cwd(), ".env");
const developmentEnv = fs.existsSync(developmentEnvPath)
  ? dotenv.parse(fs.readFileSync(developmentEnvPath))
  : {};

function parseDatabaseUrl(name) {
  const value = testEnv[name];
  if (!value) {
    console.error(`Missing ${name} in .env.test.`);
    process.exit(1);
  }

  try {
    const url = new URL(value);
    if (!url.protocol.startsWith("postgres")) throw new Error("not PostgreSQL");
    return url;
  } catch {
    console.error(`${name} in .env.test must be a valid PostgreSQL URL.`);
    process.exit(1);
  }
}

const runtimeUrl = parseDatabaseUrl("DATABASE_URL");
const directUrl = parseDatabaseUrl("DIRECT_URL");
const databaseName = decodeURIComponent(runtimeUrl.pathname.replace(/^\//, ""));

if (!/(^|[_-])(test|e2e)([_-]|$)/i.test(databaseName)) {
  console.error(
    `Refusing database operation: test database name "${databaseName}" must contain a test/e2e marker.`,
  );
  process.exit(1);
}

for (const name of ["DATABASE_URL", "DIRECT_URL"]) {
  if (testEnv[name] && Object.values(developmentEnv).includes(testEnv[name])) {
    console.error(`Refusing database operation: .env.test ${name} matches a development value.`);
    process.exit(1);
  }
}

if (runtimeUrl.hostname !== directUrl.hostname || runtimeUrl.pathname !== directUrl.pathname) {
  console.error("DATABASE_URL and DIRECT_URL must target the same isolated test database.");
  process.exit(1);
}

console.log(`Validated isolated test database target: ${databaseName}`);
