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

Below `lg`, the seller workspace works like a mobile app: every bar action keeps the seller inside the workspace, and leaving it is an explicit choice in **More**.

- **Topbar** (`SupplierDashboardTopbar`): company monogram + name, linking to the overview (`/mydashboard/seller?companyId=...`), plus notifications and the profile menu. There is no mobile hamburger; the bar's **More** tab replaces it.
- **Bottom bar** (`SupplierMobileBottomNav`, `aria-label="Seller workspace navigation"`), all links carry `?companyId=`:
  - **Overview**: `/mydashboard/seller`.
  - **Listings**: `/mydashboard/seller/listings`.
  - **Post**: raised central CTA, `/mydashboard/seller/post-product`.
  - **Inbox**: `/mydashboard/seller/leads-inbox`, with a badge of unread messages + new requests. The topbar already polls `/api/company/leads?summary=1` and re-broadcasts each result (`lib/seller-inbox-events.ts`), so the badge adds no request.
  - **More**: opens the workspace drawer. It is shown active on My requests, Packages, Storefront profile, Documents and Verification status.
- **More drawer**: company header (switcher when the user has more than one company), then **Selling** (Overview, Post a product, My listings, Leads inbox, My requests, Packages), **Company & verification** (Storefront profile, Verification documents, Verification status), **Marketplace** (home, International B2B), and a footer with **My account** (`/mydashboard`), **Main site** (`/`) and the profile/theme menu. It closes on backdrop tap, Escape, or any navigation. The bar and drawer respect iOS safe-area insets.
- `window.dispatchEvent(new CustomEvent("open-supplier-mobile-drawer"))` still opens the drawer programmatically.

### Seller pages on phones (< `sm`)

- **Overview** (updated 2026-11-10):
  - The header reads **Overview** with the verification pill (**In Review** / **Verified**) and the markets line. The company name and icon are not repeated, since the topbar already shows them.
  - "Documents under review" is shown only as that pill. Reminders that need action (missing documents, rejected documents) stay as a one-row banner: icon, title, a body of at most two lines, and the action button on the right.
  - The marketplace switch (Int'l B2B / Local B2B) is a slimmer segmented control.
  - A full-width "Post a new product" card comes first. The hero's Post/bell buttons are hidden, because the bar covers both.
  - Active Listings, New Inquiries and My Requests are three compact tiles in one row (number, then label). The sub-line shows from tablet width up.
  - "Manage" shows Listings, Leads inbox, Packages and Company profile as one tappable list.
- **My Listings**: each card shows a larger photo, a two-line title, price/quantity and the status badge; a single ⋮ menu holds Edit, Archive/Restore and Delete (desktop keeps the inline icon buttons). Tapping the photo opens the editor. Status filters scroll horizontally. The editor opens full-screen with a pinned Save/Cancel bar.
- **Post Product**: reduced side padding, a "Step X of 4" label with a segmented progress bar, and Back/Continue (Submit) pinned just above the bottom bar.

## Buyer Dashboard Mobile Navigation

- The buyer mobile bottom bar (`MobileBottomNav`, `features/buyer-dashboard/components/mobile-bottom-nav.tsx`) has 5 actions: **Overview**, **Inquiries**, central **Post**, **Messages**, **More** (drawer).
- The central **Post** CTA is a supplier-acquisition entry point:
  - Established sellers (seller role or `/api/user/seller-status`) go straight to `/mydashboard/seller/post-product`.
  - Everyone else opens `BecomeSellerModal`, the same seller-track flow as the public **Sell Hub** tab, because posting a product requires a supplier account.
- Buyers still post sourcing requests (RFQs) from the **Post Sourcing Request** button in the **More** drawer.
