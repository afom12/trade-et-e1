/**
 * Lets components outside `Navigation` open its mobile navigation drawer
 * (e.g. the menu button beside the homepage search) without sharing React state.
 */
export const OPEN_NAVIGATION_MENU_EVENT = "tradeethiopia:open-navigation-menu";

export function openNavigationMenu(): void {
  window.dispatchEvent(new Event(OPEN_NAVIGATION_MENU_EVENT));
}
