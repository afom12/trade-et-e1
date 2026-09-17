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
- Submitting search queries from header inputs redirects directly to the active
  product catalog, such as `/marketplace/local/products?q=<query>` or
  `/global/products?q=<query>`.

### 3. Wayfinding & Breadcrumbs
- Shared `Breadcrumbs` component (`components/breadcrumbs.tsx`) provides location awareness and single-click return navigation across product detail pages, company verification reviews, and user/admin dashboards.

### 5. Live Category Dropdown Menu & Local B2B Routing
- "All Categories" button across all navigation headers (Main Home, Local, Africa, Global) features live hover and touch interaction.
- On desktop, hovering or touching the "All Categories" button triggers an instant, dual-column live mega-dropdown featuring categorized shortcuts for Local & Consumer marketplace items alongside B2B & Global Trade categories with direct icons and links.
- **Local B2B Wholesale Routing**: Local B2B has a dedicated product catalog at
  `/marketplace/local/wholesale/products`. The secondary navbar, marketplace
  switcher, category routing, and marketplace cross-links open that catalog.

### 6. Global Cart Badge Count
- The cart is scoped to the Global Marketplace and lives at `/global/cart`; legacy `/cart` requests redirect there.
- The Global Marketplace navbar cart badge displays the total quantity of items stored in the shopper's cart, updates after same-tab cart changes, and syncs after cart changes from other browser tabs.

### 7. Seller Dashboard Home Navigation

- On desktop, the Home action in both seller dashboard topbars opens the International B2B product catalog at `/marketplace/b2b/products?audience=SELLER`.
- Dashboard-specific navigation remains available through the sidebar and mobile dashboard navigation.

## Notes

### 8. Auth CTA in Navbar (Updated)
- The **Register/Sign Up button has been removed** from all navbar variants (Home, Local, Africa, Global, B2B, and mobile drawer).
- A single **Login button** is now displayed in each nav when no session is active.
  - Desktop: styled as a bordered pill with the track's accent color (teal for B2B, green for others).
  - Mobile drawer: full-width green "Login to Your Account" CTA button.
- Users who need to register are guided through the unified `/sign-in` page which contains both Login and Sign Up tabs.
- **Rationale**: Reduces cognitive load and visual clutter in the navbar. The sign-in page already contains a prominent Sign Up tab, so a duplicate Register button in the nav is redundant.

### 9. Direct Marketplace Product Catalog Routing
- **Overview**: To maximize buyer engagement and minimize navigation friction, all navigation links across the platform (header, secondary navbar, marketplace switcher, mobile drawers, homepage ecosystem tiles, hero banners, category sheets, and footer links) route shoppers directly to each marketplace's product catalog:
  - **Local Marketplace**: `/marketplace/local/products`
  - **Africa Marketplace**: `/marketplace/africa/products`
  - **International B2B**: `/marketplace/b2b/products`
  - **Global Marketplace**: `/global/products`
  - **Local B2B Marketplace**: `/marketplace/local/wholesale/products`
### 10. Interactive Mobile Bottom Navigation Bar
- **Overview**: Mobile bottom navigation bars (`features/home/components/mobile-bottom-tab-bar.tsx` and `components/public-mobile-bottom-nav.tsx`) feature an elevated, tactile mobile experience:
  - **Elevated Circular Active Badge**: The currently selected active tab features a floating green circular button (`rounded-full bg-[#008751] text-white shadow-lg shadow-emerald-900/25 -mt-3.5`) with a bold green label and grounded green underline indicator pill.
  - **Notification Badges**: Red notification counters (e.g., unread Messages) display cleanly at the top-right of tab icons and scale smoothly with active states.
  - **Micro-Interactions**: Features tactile active squeeze transitions (`active:scale-90` / `active:scale-95`) with smooth position and backdrop blur transitions (`bg-white/95 backdrop-blur-xl shadow-[0_-4px_24px_rgba(0,0,0,0.06)]`).
  - **Safe-Area Support**: Strictly respects device viewport safe areas (`pb-[env(safe-area-inset-bottom)]`).

### 11. Mobile Categories Sheet & Drawer Lifecycle
- **Route Change Dismissal**: The Categories sheet automatically closes whenever client-side navigation occurs (`pathname` changes), preventing the sheet from lingering or overlaying destination pages.
- **Toggle Support**: Tapping the "Categories" tab in the mobile bottom navigation bar when the sheet is already open toggles it closed (`setCategoriesOpen((prev) => !prev)`).
- **Body Scroll Lock**: Opening the sheet locks background page scrolling (`document.body.style.overflow = "hidden"`), eliminating background scroll chaining.
- **Swipe-Down to Dismiss**: The top drag pill handle and header support native touch pull-down gestures (`onTouchStart`, `onTouchMove`, `onTouchEnd`) with visual resistance, automatically dismissing when dragged past 65px.
- **Inactive Pointer Events & Visibility**: When closed, the backdrop and sheet container enforce `pointer-events-none invisible` to ensure zero touch interception or shadow bleed across viewports.
- **Accessible Touch Target**: The close (`X`) button conforms to standard touch targets with a minimum `44px × 44px` hit area.
- **Reactive Catalog Query Sync**: Selecting any category from the sheet synchronizes with `searchParams` on catalog pages (such as `/global/products`), immediately refreshing filtered listings.

