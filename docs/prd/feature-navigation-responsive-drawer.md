# Feature: Responsive Navigation Drawer

## Summary

The navigation now includes a mobile drawer menu for viewport sizes below desktop (`lg`).

## Behavior

- On small and medium screens, a menu toggle appears in the top row.
- Tapping the toggle opens a right-side drawer with:
  - Main navigation links (Home, Directory, E-Shop, Training & Consultancy, Media)
  - Marketplace links (All Categories, Best Sellers, Partners, Customer Service, Become a Seller)
  - Auth action (`Login / Register` when signed out, `Sign Out` when signed in)
- Clicking outside the drawer closes it.
- Desktop navigation and mega menus remain unchanged.
- Mobile headers hide the standalone green globe logo tile while retaining the
  TradeEthiopia wordmark; the logo tile remains visible at each header's desktop
  breakpoint.
- In desktop profile dropdown, admin users now see a `Dashboard` shortcut to `/dashboard`.

## UX Notes

- Drawer uses an overlay backdrop and slide-in animation.
- The behavior is dark-mode compatible and works with existing `ModeToggle`.
# Seller dashboard home navigation

Seller dashboards expose a persistent Home action in the desktop top bar and
the first mobile bottom-navigation position. It returns to the selected
company's current Local or International dashboard overview. The separate
Back to Main Site action remains in the sidebar/mobile drawer.
