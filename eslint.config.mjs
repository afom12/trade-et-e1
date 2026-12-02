import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Legacy marketplace pages still contain loosely typed integration
      // payloads. Keep them visible while allowing behavioral quality gates to
      // fail only on correctness rules during the incremental typing cleanup.
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-playwright/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated Prisma client and assets
    "app/generated/**",
    // Build and utility scripts
    "scripts/*.cjs",
    // Throwaway local debugging scripts, not shipped code.
    "scratch/**",
    "scratch-*.{js,mjs,cjs,ts}",
    // Editor-managed nested checkouts are linted in their own workspace.
    ".kilo/worktrees/**",
    // Generated test output.
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
