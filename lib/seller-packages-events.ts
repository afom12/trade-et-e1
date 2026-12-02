/** Fired after a post is created, archived, restored or deleted so Post Product reloads its package counts. */
export const SELLER_PACKAGES_CHANGED_EVENT = "seller-packages:changed";

export function notifySellerPackagesChanged() {
  window.dispatchEvent(new Event(SELLER_PACKAGES_CHANGED_EVENT));
}
