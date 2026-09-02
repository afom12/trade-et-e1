import assert from "node:assert/strict";
import test from "node:test";
import { normalizePostgresSslMode } from "../lib/database-url";

test("makes node-postgres legacy strict SSL behavior explicit", () => {
  const normalized = normalizePostgresSslMode(
    "postgresql://user:password@db.example.com/app?sslmode=require&channel_binding=require",
  );

  const url = new URL(normalized!);
  assert.equal(url.searchParams.get("sslmode"), "verify-full");
  assert.equal(url.searchParams.get("channel_binding"), "require");
});

test("preserves an explicit libpq compatibility choice", () => {
  const connectionString =
    "postgresql://user:password@db.example.com/app?uselibpqcompat=true&sslmode=require";

  assert.equal(normalizePostgresSslMode(connectionString), connectionString);
});

test("leaves missing and invalid connection strings for the driver to validate", () => {
  assert.equal(normalizePostgresSslMode(undefined), undefined);
  assert.equal(normalizePostgresSslMode("not-a-url"), "not-a-url");
});
