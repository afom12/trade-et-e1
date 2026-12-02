/**
 * "Contact supplier" started while signed out: what was being contacted, kept
 * for this tab while the visitor signs in, so the contact window reopens on the
 * same page afterwards. Browser-only; storage failures just skip the reopen.
 */

export type PendingContact = {
  defaultItemRequested?: string;
  defaultAmount?: string;
  source?: "PRODUCT_INQUIRY" | "SERVICE_REQUEST" | "PACKAGE_UPGRADE" | "DIRECT_CONTACT";
  track?: "local_ecommerce" | "international_b2b" | "global";
  targetCompanyId?: string;
  b2bProductId?: string;
  localProductId?: string;
};

const KEY = "trade_et_pending_contact";
/** A sign-in that takes longer than this no longer reopens the window. */
export const PENDING_CONTACT_TTL_MS = 30 * 60_000;

type Stored = { path: string; savedAt: number; contact: PendingContact };

export function currentPath() {
  return `${window.location.pathname}${window.location.search}`;
}

export function savePendingContact(contact: PendingContact, path = currentPath()) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ path, savedAt: Date.now(), contact } satisfies Stored));
  } catch {
    // Storage unavailable: the visitor reopens the window themselves.
  }
}

/** The pending contact for `path`, if recent enough. Does not remove it. */
export function peekPendingContact(path = currentPath(), now = Date.now()): PendingContact | null {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null") as Stored | null;
    if (!stored || stored.path !== path || now - stored.savedAt > PENDING_CONTACT_TTL_MS) return null;
    return stored.contact && typeof stored.contact === "object" ? stored.contact : null;
  } catch {
    return null;
  }
}

export function clearPendingContact() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // nothing to clear
  }
}
