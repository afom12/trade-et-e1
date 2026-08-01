# System Wayfinding & Navigation Specification

## Overview
This document specifies the navigation structure, breadcrumb wayfinding, search routing, and sister platform integration across TradeEthiopia.

## Key Navigation Workflows

### 1. Sister Platform Links
The top secondary navbar and mobile menu link directly to TradeEthiopia's sister platforms:
- **Enisra Jobs**: Opens `https://enisra.com` in a new tab with `target="_blank"` and `rel="noopener noreferrer"`.
- **Tesbinn Training**: Opens `https://tesbinn.com` in a new tab with `target="_blank"` and `rel="noopener noreferrer"`.
- **TradEx TV Media**: Opens `https://tradextv.com` in a new tab with `target="_blank"` and `rel="noopener noreferrer"`.

### 2. Functional Search Bar
- Submitting search queries from header inputs redirects directly to `/marketplace/local?q=<query>` or `/global?q=<query>` depending on context.

### 3. Wayfinding & Breadcrumbs
- Shared `Breadcrumbs` component (`components/breadcrumbs.tsx`) provides location awareness and single-click return navigation across product detail pages, company verification reviews, and user/admin dashboards.

### 5. Live Category Dropdown Menu & Local B2B Routing
- "All Categories" button across all navigation headers (Main Home, Local, Africa, Global) features live hover and touch interaction.
- On desktop, hovering or touching the "All Categories" button triggers an instant, dual-column live mega-dropdown featuring categorized shortcuts for Local & Consumer marketplace items alongside B2B & Global Trade categories with direct icons and links.
- **Local B2B Wholesale Routing**: Re-homed under the Local Marketplace route tree at `/marketplace/local/wholesale`. The "Local B2B" links in the secondary navbar and scope switcher point directly to `/marketplace/local/wholesale`.

### 6. Global Cart Badge Count
- The cart is scoped to the Global Marketplace and lives at `/global/cart`; legacy `/cart` requests redirect there.
- The Global Marketplace navbar cart badge displays the total quantity of items stored in the shopper's cart, updates after same-tab cart changes, and syncs after cart changes from other browser tabs.

### 7. Seller Dashboard Home Navigation

- On desktop, the Home action in both seller dashboard topbars opens the International B2B marketplace at `/marketplace/b2b?audience=SELLER`.
- Dashboard-specific navigation remains available through the sidebar and mobile dashboard navigation.

## Notes

### 8. Auth CTA in Navbar (Updated)
- The **Register/Sign Up button has been removed** from all navbar variants (Home, Local, Africa, Global, B2B, and mobile drawer).
- A single **Login button** is now displayed in each nav when no session is active.
  - Desktop: styled as a bordered pill with the track's accent color (teal for B2B, green for others).
  - Mobile drawer: full-width green "Login to Your Account" CTA button.
- Users who need to register are guided through the unified `/sign-in` page which contains both Login and Sign Up tabs.
- **Rationale**: Reduces cognitive load and visual clutter in the navbar. The sign-in page already contains a prominent Sign Up tab, so a duplicate Register button in the nav is redundant.
