# Mobile responsive foundations

## Goal

Keep public, buyer, seller, and admin experiences usable on narrow phones, modern phones, and devices with bottom safe-area insets without introducing separate mobile-only business flows.

## Responsive behavior

- Pages must not create document-level horizontal scrolling at 320 CSS pixels or wider. Intentionally scrollable controls, tab rows, and tables remain locally scrollable.
- Media is constrained to its containing block by default.
- Fixed mobile bottom navigation includes the device safe-area inset, and page content reserves the same space so actions are not obscured.
- Full-height seller workspace shells use the dynamic viewport height so browser chrome changes do not clip content.
- Interactive mobile service tiles support keyboard focus and allow long labels to wrap inside their grid cell.
- The Terms agreement index and legal-help card remain in normal document flow on mobile; sticky sidebar behavior starts at the desktop breakpoint so legal content cannot overlap agreement sections.
- Mobile catalog routes show one primary contextual search field. On the Local Marketplace, the navbar search submits the live listing query and its adjacent control opens the complete contextual filter sheet; the duplicate search row inside the product feed is omitted.
- The Local Marketplace breadcrumb/listing-count/post-ad summary card is hidden on phone widths to prioritize search, filters, active categories, and product results. It remains visible from the small-tablet breakpoint upward.
- The Local Marketplace results toolbar omits the redundant “Showing N listings” copy and keeps sorting plus grid/list view controls in one compact row.
- The International B2B Wholesale product catalog (`/marketplace/b2b/products`) streamlines mobile browsing by removing the hero banner and redundant search/discovery card completely, keeping primary search anchored in the mobile header navigation.
- Category pivoting on mobile uses a clean horizontal pill strip of export sectors with icons and names, removing clutter and offer counts/numbers. The modal category sheet similarly focuses on sector names and icons with active checkmarks.
- The mobile results toolbar adopts the unified Local Marketplace pill holder design: a rounded-full Categories trigger pill on the left, a rounded-full Sort dropdown pill, and an `inline-flex items-center rounded-full border border-slate-200/90 bg-white p-1 shadow-2xs` pill holder for the Grid and List view switcher buttons.
- On mobile devices, the International B2B catalog renders products in a balanced, high-converting 2-column grid (`grid-cols-2 gap-3`) with square aspect-ratio images, verified supplier badges, location/category tags, and a streamlined single "Quote" action button (desktop maintains "Quote", "View Details", and "Share").
- Standardized, Shared Infinite Scroll Architecture:
  - Centralized hook `useInfiniteScroll` (`hooks/use-infinite-scroll.ts`) and shared UI component `InfiniteScrollSentinel` (`components/ui/infinite-scroll-sentinel.tsx`) replace ad-hoc observers across catalogs (International B2B and Local Marketplace).
  - Enforces 7 core architectural rules:
    1. Zero initial waterfall: Observer activates only on actual viewport intersection; initial page remains 100% server-rendered.
    2. Concurrency protection: Dual-lock state and ref guards prevent overlapping requests or duplicate queries.
    3. Optimized 36-item grid batching: Exactly 36 items per page ensures clean grid math across 2-col mobile, 3-col tablet, 4-col desktop, and 6-col wide displays with zero trailing orphan items.
    4. 100-Product Milestone Checkpoint: After ~100 items (3 pages $\times$ 36 = 108 products), automatic infinite scrolling pauses and renders an engaging checkpoint card with "View More Products (Continue Scrolling)". This preserves mobile memory/battery and enables users to reach footer navigation links without being trapped in an endless feed.
    5. Lookahead prefetching: Configurable `rootMargin` (default 350px) loads the next batch before the user hits the bottom.
    6. Resilient error handling: In-place network failure message with an immediate "Try again" retry trigger without resetting feed state.
    7. Clean teardown: Automatic disconnection on unmount or when `disabled` / all records loaded.
- Seller Workspace Mobile Optimization:
  - Welcome Hero Banner: Adopts compact mobile padding (`px-4 py-4 sm:px-8 sm:py-6`) and scaled responsive typography. Maintains touch-friendly "Post Product" and notification bell buttons on mobile.
  - KPI Stat Cards 2x2 Responsive Grid: Replaces the stacked single-column cards on mobile (<1024px) with a clean, balanced 2x2 grid (`grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3`) featuring compact card padding (`p-3 sm:p-4`), concise metrics (`text-xl sm:text-2xl`), and truncated labels, expanding to 4 columns on desktop.
  - Preserved Quick Actions & Product Management Sections: Retains all essential seller actions ("Post New Product", "Manage Listings", "View Leads Inbox", "Browse Packages", "Company Profile") across both mobile and desktop viewports, using touch-friendly, compact padding (`p-2.5 sm:p-3`) and responsive typography to ensure swift access without overwhelming vertical screen space.
  - Inquiries & Subscription Status: Preserves Recent Inquiries and full subscription status details with mobile-optimized cards.
  - Supplier Topbar: Redundant "Home" and "Messages" text-links are hidden on mobile (`hidden sm:flex`), preventing topbar cramming and horizontal overflow on narrow screens (320px–375px).
  - Listings Panel Quota Card: The 10-badge feature entitlement list is hidden on phone viewports (`hidden sm:flex`) to avoid pushing product search and listing cards below the fold.

## Regression coverage

- `unit/infinite-scroll.test.ts` validates hook lifecycle, dual-lock state guards, sentinel rendering, retry button dispatch, and completion state badges.
- `tests/mobile-responsiveness.spec.ts` checks representative public routes (including `/marketplace/b2b/products`) at 320 x 568 and 390 x 844 viewports for document-level horizontal overflow. It also verifies that the shared public mobile navigation remains fixed and visible.
- `tests/b2b-marketplace-performance.spec.ts` validates zero API waterfall requests on initial B2B catalog loads with active query and category filters, and guarantees proper server rendering.

## Acceptance criteria

- Representative public routes fit the viewport at both supported test widths without document-level overflow.
- International B2B catalog cards render in a balanced 2-column layout on mobile with clear images, typography, and lead action buttons.
- Infinite scroll executes smoothly across catalogs through the unified hook and sentinel without performance degradation, thread blocking, or redundant network requests.
- Bottom navigation remains usable above iOS and Android gesture areas.
- Categories sheet only fetches live statistics on demand when opened.
- Seller dashboard content scrolls within the visible dynamic viewport.
- Long service labels cannot force their grid column wider than the viewport.

## One mobile bottom bar (2026-10-30)

Public pages show a single bottom bar: `MobileBottomTabBar` from the public layout. The B2B and
Africa header variants no longer add `PublicMobileBottomNav` underneath it (it sat hidden behind
the layout bar and loaded its own Sell window). The component file is unused and kept.

## Page top spacing and narrow-phone fixes (2026-10-30)

- Every public header variant except B2B adds its own spacer below the fixed header
  (`h-[118px]`/`h-[64px]` on phones, `lg:h-[108px]`). Pages under those headers use a small top
  margin (`pt-6 sm:pt-8`), never a second header-height padding (`pt-24`…`pt-40`), which left a
  large empty gap under the header on the payment, receipt, onboarding, Packages, company,
  Suppliers, Global cart and policy pages.
- On phones the onboarding pages hide the "Why Join Our Platform?" cards, so the form (or "Pay for
  your package first") sits right below the banner.
- Global Market: the header logo is smaller below `sm` so menu, logo and icons fit 360 px; the
  products toolbar (Filters, Sort, view) is full width and wraps on phones instead of making the
  page scroll sideways.
- Audit method: pages at 360x780, flagging page-level sideways scroll and elements past the screen
  edge outside a scroll container (the closed mobile drawer is expected off-screen).

