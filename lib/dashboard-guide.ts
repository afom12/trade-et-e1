/**
 * Replays the guide (DashboardTour) mounted on the current dashboard. Phones
 * have no floating help button, so account menus call this instead.
 */
export const SHOW_DASHBOARD_GUIDE_EVENT = "te:show-dashboard-guide";

export function showDashboardGuide() {
  window.dispatchEvent(new Event(SHOW_DASHBOARD_GUIDE_EVENT));
}
