#!/usr/bin/env node
import { spawn } from "node:child_process";

const [command, ...args] = process.argv.slice(2);

if (!command) {
  console.error("Usage: node scripts/run-with-secure-tls.mjs <command> [args...]");
  process.exit(1);
}

const env = { ...process.env };
if (env.NODE_TLS_REJECT_UNAUTHORIZED === "0") {
  delete env.NODE_TLS_REJECT_UNAUTHORIZED;
  console.warn("Removed insecure inherited NODE_TLS_REJECT_UNAUTHORIZED=0 override.");
}

const child = spawn(command, args, {
  stdio: "inherit",
  env,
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
