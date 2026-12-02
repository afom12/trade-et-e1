import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const shellPath = new URL(
  "../app/(dashboard)/dashboard/_components/admin-dashboard-shell.tsx",
  import.meta.url,
);
const stylesPath = new URL("../app/globals.css", import.meta.url);

test("admin typography is scoped to the dashboard shell", async () => {
  const [shell, styles] = await Promise.all([
    readFile(shellPath, "utf8"),
    readFile(stylesPath, "utf8"),
  ]);

  assert.match(shell, /className="admin-dashboard-typography /);
  assert.match(styles, /\.admin-dashboard-typography \.font-black\s*{\s*font-weight: 700;/);
  assert.match(styles, /\.admin-dashboard-typography \.font-extrabold\s*{\s*font-weight: 650;/);
  assert.match(styles, /\.admin-dashboard-typography \.font-bold\s*{\s*font-weight: 600;/);
  assert.match(styles, /\.admin-dashboard-typography \.font-semibold\s*{\s*font-weight: 550;/);
  assert.doesNotMatch(styles, /^\.font-(?:black|extrabold|bold|semibold)\s*{/m);
});
