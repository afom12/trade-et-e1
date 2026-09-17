#!/usr/bin/env node
/**
 * Run a command with NODE_ENV=test.
 *
 * `NODE_ENV=test <cmd>` is POSIX-only and fails on Windows (npm runs scripts
 * through cmd.exe), so test scripts go through this wrapper instead. Setting
 * NODE_ENV is not cosmetic here: `prisma.config.ts` uses it to decide whether
 * to load `.env.test` or `.env`, so losing it points the Prisma CLI at the
 * development database.
 */
import { spawn } from "node:child_process";

const [command, ...args] = process.argv.slice(2);

if (!command) {
  console.error("Usage: node scripts/with-test-env.mjs <command> [args...]");
  process.exit(1);
}

const child = spawn(command, args, {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: "test",
    NODE_TLS_REJECT_UNAUTHORIZED: undefined,
  },
  // Resolves npx/npm through the platform shell (needed for .cmd shims on Windows).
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
  console.error(`Failed to run "${command}":`, error.message);
  process.exit(1);
});
