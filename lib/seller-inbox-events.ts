/**
 * The seller topbar already polls the leads summary; it re-broadcasts each
 * result so other workspace chrome (the mobile bottom bar's Inbox badge) can
 * show the same counts without a second poll.
 */
export const SELLER_INBOX_SUMMARY_EVENT = "seller-inbox:summary";

export type SellerInboxSummary = { unreadMessages: number; newRequests: number };

export function publishSellerInboxSummary(summary: SellerInboxSummary) {
  window.dispatchEvent(new CustomEvent<SellerInboxSummary>(SELLER_INBOX_SUMMARY_EVENT, { detail: summary }));
}
