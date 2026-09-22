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
  - **Seller Intent & Supplier Onboarding Flow**: Tapping the "Sell" tab on mobile bottom navigation explicitly treats the visitor or buyer as intending to sell products or become a supplier. Instead of routing to `/mydashboard` (which bounces buyers back to their buyer workspace), it triggers the interactive `BecomeSellerModal` directly, presenting track options (International B2B, Local Wholesale), seller packages & pricing, and WhatsApp onboarding guidance.
  - **Role-Aware Dashboard Navigation**: The 5th option on the mobile bottom navigation bar is set to "Dashboard" (featuring `LayoutDashboard` icon), directing to `/mydashboard`. The platform's role-aware server router automatically directs users to their appropriate dashboard workspace (`/mydashboard/buyer` for buyers, `/mydashboard/seller` for suppliers/sellers, `/dashboard` for platform admins, or the workspace picker for multi-company members). Unauthenticated users are redirected cleanly to `/sign-in?callbackUrl=/mydashboard`.

### 11. Buyer Dashboard "Become a Seller" & Mode Switching
- **Streamlined Layout**: Removed the redundant static "Want to sell products on TradeEthiopia?" banner from the buyer workspace (`/mydashboard/buyer`) to maximize vertical space for active sourcing tasks.
- **Dedicated Seller Mode Trigger**: Kept clean, tactile "Seller Mode" quick-action button in the Navy Command Deck and Sell tab in mobile bottom navigation triggering the `BecomeSellerModal`.
- **Deep-linking & Auto-open**: The Buyer Dashboard inspects query parameters (`?action=become-seller` or `?becomeSeller=true`) and automatically opens the seller onboarding dialog upon arrival.

### 12. Mobile Categories Sheet & Drawer Lifecycle
- **Route Change Dismissal**: The Categories sheet automatically closes whenever client-side navigation occurs (`pathname` changes), preventing the sheet from lingering or overlaying destination pages.
- **Toggle Support**: Tapping the "Categories" tab in the mobile bottom navigation bar when the sheet is already open toggles it closed (`setCategoriesOpen((prev) => !prev)`).
- **Body Scroll Lock**: Opening the sheet locks background page scrolling (`document.body.style.overflow = "hidden"`), eliminating background scroll chaining.
- **Swipe-Down to Dismiss**: The top drag pill handle and header support native touch pull-down gestures (`onTouchStart`, `onTouchMove`, `onTouchEnd`) with visual resistance, automatically dismissing when dragged past 65px.
- **Inactive Pointer Events & Visibility**: When closed, the backdrop and sheet container enforce `pointer-events-none invisible` to ensure zero touch interception or shadow bleed across viewports.
- **Accessible Touch Target**: The close (`X`) button conforms to standard touch targets with a minimum `44px × 44px` hit area.
### 13. Africa Marketplace Navigation Streamlining
- **Streamlined Subnav & Header Actions**: Removed redundant "Products" link and "Sell on TradeEthiopia" CTA from the Africa Marketplace secondary navigation bar and top-bar action row.
- **Audience Clarity**: Visitors to `/marketplace/africa/products` are already in the product catalog; primary navigation is focused on trade modalities ("B2B Trade", "Global Trade", "Trade Leads", "Consultancy"), eliminating duplicate actions.

### 14. Platform-Wide Top Navigation Bar Standardization
- **Uniform Clean Layout**: Standardized the top header across International B2B, Local Marketplace, Africa Marketplace, and Global Marketplace to a consistent, uncluttered structure:
  `[Logo] [Marketplace Switcher] [Center Search Bar] [Notification Bell] [Wishlist] [Auth / Profile]`
- **Removed Top-Bar Clutter**:
  - Removed "Packages" and "Consultancy" CTA buttons from the International B2B top header.
  - Removed "Sell on TradeEthiopia" and "Consultancy" buttons from the Local Marketplace top header.
  - Added Wishlist icon to the International B2B top header for feature parity with other marketplaces.

### 15. Standardized Slide Bar & Active Page Dynamic Exclusion
- **Uniform Desktop Secondary Navigation (Slide Bar)**:
  - **Standardized Container**: Standardized across all 5 navigation branches (Default Home, Local Marketplace, Africa Marketplace, Global Marketplace, International B2B) to `relative hidden border-t border-gray-100 lg:block bg-white` with `h-11` items row.
  - **Categories Anchor**: Uniform green `Categories` dropdown trigger button (`bg-[#1a6b3c]` with hover `bg-[#15572f]`, `Menu` icon, and animated `ChevronDown`) on the left of the slide bar across all pages.
  - **Standard Item Styling**: `flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 whitespace-nowrap flex-shrink-0 transition` with uniform green `h-3.5 w-3.5 text-[#1a6b3c]` icon.
- **Dynamic Active Page Exclusion**:
  - Implemented `getFilteredMarketplaces(pathname)` in `lib/navigation-marketplaces.ts`.
  - The currently active marketplace is dynamically filtered out from both the desktop secondary slide bar and the mobile drawer slide bar.
  - The active page is neither visible nor highlighted, eliminating confusion and redundant self-referential links.
  - On `/marketplace/local/products`, Local Market is excluded; Local B2B remains available for wholesale switching.
  - On `/marketplace/local/wholesale/products`, Local B2B is excluded; Local Market remains available for retail switching.
  - On `/marketplace/africa/products`, African Market is excluded.
  - On `/global/products`, Global Market is excluded.
  - On `/marketplace/b2b/products` and `/b2b`, International B2B is excluded.
  - On `/consultancy`, Consultancy is excluded.
  - On `/`, all 6 marketplaces are visible.
- **Mobile Drawer Standardization**:
  - Uniform slide-in drawer layout featuring `TradeEthiopia` logo header with close `X` button, followed by clean `Marketplaces` list (filtered, without active page or active highlight color), `Sister Platforms & Services` (Tesbinn Training, Enisra Jobs, Expo, ShebaLandTour, BunaTale Coffee, TradEx TV Media), and authentication/account controls.
- **Conditional Seller Onboarding Section in Mobile Drawer (`isBuyer`)**:
  - The "Seller" section containing "Sell on TradeEthiopia" is conditionally displayed only when the user is logged in as a Buyer (`isBuyer`).
  - For unauthenticated visitors (guests) and accounts that are already Sellers, Suppliers, or Admins, this section is completely removed from the mobile drawer.
  - When visible to buyers, clicking "Sell on TradeEthiopia" opens the `MobileSellerModal` to facilitate seamless seller onboarding and account upgrade.

### 16. Buyer Dashboard Focused Sourcing Architecture
- **Deduplicated Mobile Search**: Suppressed the redundant global search row from `BuyerDashboardHeader` on mobile viewports so that the buyer dashboard features only its dedicated, context-aware quick search and filter bar.
- **Navy Command Deck**: Styled container (`#0b1728`) presenting user identity with verified checkmark, greeting, full-width emerald `Post Sourcing Request` button, and two quick-action buttons (`Browse Products` and `Seller Mode`).
- **Minimized Sourcing Pipeline KPI Grid**: Compact 2x2 cards (`rounded-xl p-2.5 sm:p-3`, smaller icons, softer `text-lg sm:text-xl font-bold` counters) with `Live Sync` pulse badge tracking Active Sourcing Inquiries, In Queue Pending Quotes, In Progress Supplier Chats, and Watchlist Saved Products.
- **Softened Section Typography**: Replaced heavy `font-extrabold` and `font-black` typography with clean `font-semibold` and `font-medium` weights across pipeline headers, workspace navigation pills, and table headers.
- **Workspace Navigation Pills**: Tactile horizontal scroll pills switching dynamically between Sourcing Inquiries, Saved Wishlist, Verified Exporters, and Trade Toolkit, maximizing focus on buyer operations without static showcases.

