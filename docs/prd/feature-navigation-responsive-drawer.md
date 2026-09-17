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
## Seller Dashboard Mobile Navigation

- A responsive hamburger menu button (`Menu`) is located on the top navbar (`SupplierDashboardTopbar`) on mobile (`lg:hidden`). Tapping it opens the slide-over workspace drawer containing company switcher, all workspace tools, verification documents, and external marketplace links.
- The workspace title in the topbar is directly linked to the current seller dashboard overview (`/mydashboard/seller?companyId=...`).
- The mobile bottom navigation bar (`SupplierMobileBottomNav`) features 5 dedicated actions:
  - **Home**: Direct link to the public marketplace homepage (`/`).
  - **Listings**: Direct link to seller listings (`/mydashboard/seller/listings`).
  - **Post**: Elevated central CTA to post new products (`/mydashboard/seller/post-product`).
  - **Inbox**: Quick link to leads and customer inquiries (`/mydashboard/seller/leads-inbox`).
  - **Accounts**: Direct return path to the user's main personal dashboard (`/mydashboard`).
- In addition, the slide-over drawer includes quick action footers for both the User Account Dashboard (`/mydashboard`) and Main Site Home (`/`), as well as full profile and theme controls.
