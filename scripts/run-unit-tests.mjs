#!/usr/bin/env node
/**
 * Discover and run the `node:test` unit suites under `unit/`.
 *
 * The shell glob (`unit/*.test.ts`) is not expanded by cmd.exe, and Node 20's
 * test runner does not glob TypeScript paths itself, so the file list is
 * resolved here and passed to tsx explicitly.
 */
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

const UNIT_DIR = "unit";

const testFiles = readdirSync(UNIT_DIR, { recursive: true })
  .map((entry) => entry.toString())
  .filter((entry) => entry.endsWith(".test.ts"))
  .map((entry) => path.posix.join(UNIT_DIR, entry.split(path.sep).join("/")))
  .sort();

if (testFiles.length === 0) {
  console.error(`No *.test.ts files found under ${UNIT_DIR}/`);
  process.exit(1);
}

const child = spawn("npx", ["tsx", "--test", ...testFiles], {
  stdio: "inherit",
  shell: true,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});

child.on("error", (error) => {
  console.error("Failed to run unit tests:", error.message);
  process.exit(1);
});
