import test from "node:test";
import assert from "node:assert/strict";
import { clearPendingContact, peekPendingContact, PENDING_CONTACT_TTL_MS, savePendingContact } from "../lib/pending-contact";

// Minimal browser stand-in: sessionStorage and the current address.
const store = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  sessionStorage: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  },
  location: { pathname: "/marketplace/b2b/products", search: "?category=coffee" },
};

test("Contact supplier reopens on the same page after signing in", async (t) => {
  t.afterEach(() => store.clear());

  await t.test("remembers the product and supplier for the page it started on", () => {
    savePendingContact({ b2bProductId: "p1", targetCompanyId: "c1", defaultItemRequested: "Coffee" });
    assert.deepEqual(peekPendingContact(), { b2bProductId: "p1", targetCompanyId: "c1", defaultItemRequested: "Coffee" });
  });

  await t.test("does not reopen on another page", () => {
    savePendingContact({ b2bProductId: "p1" }, "/marketplace/b2b/products?category=tea");
    assert.equal(peekPendingContact(), null);
  });

  await t.test("expires after the sign-in window", () => {
    savePendingContact({ b2bProductId: "p1" });
    assert.equal(peekPendingContact(undefined, Date.now() + PENDING_CONTACT_TTL_MS + 1), null);
  });

  await t.test("is used once", () => {
    savePendingContact({ b2bProductId: "p1" });
    clearPendingContact();
    assert.equal(peekPendingContact(), null);
  });
});
