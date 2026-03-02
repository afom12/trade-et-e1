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
- In desktop profile dropdown, admin users now see a `Dashboard` shortcut to `/dashboard`.

## UX Notes

- Drawer uses an overlay backdrop and slide-in animation.
- The behavior is dark-mode compatible and works with existing `ModeToggle`.
