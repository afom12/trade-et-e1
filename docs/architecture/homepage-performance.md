# Homepage performance architecture

The public homepage renders its catalog data on the server so products, suppliers, and promotions are present in the initial HTML. It does not depend on browser-side API requests after hydration.

## Data flow

1. `app/(main)/page.tsx` requests all homepage datasets through `lib/homepage-data.ts`.
2. Product, supplier, and promotion reads run concurrently.
3. Each dataset is cached independently using the Next.js Data Cache.
4. Neon PostgreSQL is queried only on a cache miss or revalidation.
5. A failed dataset returns an empty section without failing the complete homepage response.

## Cache policy

| Dataset | Row limit | Revalidation | Tag |
| --- | ---: | ---: | --- |
| Latest products (24 newest + 24 rotating) | 48 | 60 seconds | `homepage-products` |
| Featured B2B products | 10 | 60 seconds | `homepage-products` |
| Verified suppliers (complete profiles first) | 12 | 120 seconds | `homepage-suppliers` |
| Featured promotions | All ordered featured records | 300 seconds | `homepage-promotions` |

Admin product, company-verification, company-profile, and promotion mutations mark only their associated cache tag stale. Next.js may serve the previous cached value while refreshing it in the background.

## Redis decision

Redis is not part of the initial homepage read path. The built-in Next.js cache is the preferred first layer. A shared Redis-backed cache handler should be considered only if the application is self-hosted across multiple instances, needs coordinated tag invalidation, or production measurements show repeated database pressure that the platform cache does not address.

PostgreSQL remains the source of truth in every deployment.

## Media delivery

Homepage Appwrite file-view URLs are converted to the Appwrite preview endpoint with bounded widths, WebP output, and explicit quality. These previews are delivered directly from Appwrite's image cache instead of being proxied again through the Next.js image optimizer.

Promotion videos never autoplay as below-the-fold backgrounds. Promotion artwork is rendered as the section background, and video metadata is requested only after a visitor opens the video dialog. This prevents large uploaded videos from competing with the hero and product images during initial load.

The first featured promotion returned by `displayOrder` is also supplied to the compact advertisement under Latest Products. Both placements therefore use the same admin-managed record and the `homepage-promotions` invalidation tag; no separate browser request or duplicate advertisement store is required.

The Latest Products feed queries approved International B2B, Local B2B/B2C, and African products in parallel, merges them by `createdAt` and picks from them with `pickHomepageLatest` (`lib/homepage-latest-rotation.ts`): duplicate product names are dropped, the 24 newest come first, then 24 "discover" products from deeper in the latest pool (up to 120 latest B2B products plus 24 Local and 24 Africa) in a window that moves every hour, so returning visitors see different products. Each item is tagged `latestGroup: "newest" | "discover"`. Phones and tablets show only the first twelve, the newest; the desktop rows use all of them. Each normalized item carries its source marketplace label and canonical detail URL. The merge is server-side and covered by the existing homepage product cache, so it adds no browser-side catalog requests.

The homepage supplier list (`listVerifiedCompaniesCompleteFirst`, `lib/company-readiness-data.ts`) shows every verified company, complete profiles first (tagline, About text, logo, city, a phone or email and an approved listing), then featured, then newest. See `docs/architecture/admin-managed-company-profiles.md`. Approving a product does not invalidate `homepage-suppliers`, so a company whose profile becomes complete through a product approval moves up within the 120-second revalidation window.

The desktop Verified Suppliers strip (`DesktopVerifiedSuppliersStrip`) spans the same width as the product rows. It shows two rows at 3 / 4 / 5 columns (`lg` / `xl` / `2xl`): up to 5 / 7 / 9 companies, and a "Get your company verified" tile in the last slot that stretches over any leftover columns, so the grid is always full, whether there is 1 company or 12.

## Desktop full-width layout (trial)

`SHOW_DESKTOP_SIDE_COLUMNS` in `app/(main)/page.tsx` is a temporary switch, currently `false`. While it is off, from `lg` upward:

- the TradEx TV and Verified Suppliers side columns are not rendered;
- "Recommended for you" breaks out of the 1500px content cap to the desktop viewport gutters (`LatestProductsSection` `wideDesktop`). Row 1 holds the newest products and row 2 the hourly discover set (without discover products the list is split evenly; six or fewer make one row), so no empty grid cells are left. Each row is a hand-scrollable rail of fixed-size cards (200 / 212 / 224px at `lg` / `xl` / `2xl`); row 1 drifts slowly to the left (20 px/s) and row 2 to the right (18 px/s), and each loops seamlessly in either direction: a row with at least four cards repeats them just enough to fill the screen, and the repeats are `aria-hidden` and `inert`. Motion (`useGlideCarousel`, 2026-11-16) moves each row's track with a `translate3d` transform, so it glides at sub-pixel precision instead of stepping a pixel at a time. Visitors can drag with a mouse or swipe on touch in either direction (a press becomes a drag after 6px, so clicks still open products, and the click that ends a drag is swallowed); releasing coasts with momentum. Trackpad horizontal swipes and Shift+wheel move the row 1:1; vertical wheel and vertical touch scrolling stay with the page (`touch-action: pan-y`). Native link and image dragging is disabled inside the rows. The drift eases in, pauses while a row is hovered by a mouse or has keyboard focus, waits 2.5 seconds after any input, stops entirely off screen or in a hidden tab, and never runs with `prefers-reduced-motion: reduce`. Tabbing to a card glides it into view; the header arrows glide both rows by three cards with an ease-out;
- desktop cards use roomier content spacing, a softer border and elevation, and a subtle hover lift; all of these rules begin at `lg`, so the existing phone and tablet card layout is unchanged;
- the "Sell on TradeEthiopia" banner is hidden and `DesktopVerifiedSuppliersStrip` (verified supplier cards plus the "Become a supplier" link) renders under the rail.

Below `lg` nothing changes. Setting the switch to `true` restores the three-column desktop layout.

Saved-product state is scoped to `app/(main)/marketplace/layout.tsx`; the homepage no longer hydrates that provider or checks saved-product access when it has no save controls.

## Typography and layout ownership

The homepage uses Plus Jakarta Sans, loaded with `next/font/google` in `app/(main)/page.tsx` (not the root layout), so the font is self-hosted by Next.js and downloaded only on routes that import it. The `--font-home` token in `app/globals.css` applies it through the `font-home` utility and falls back to Geist. The footer is rendered outside the font wrapper and keeps the site font.

`app/(main)/page.tsx` owns the horizontal gutter (12px mobile, 24px tablet, 40px desktop) and the vertical rhythm between sections (20px, 28px, 32px). Homepage sections render only their own content and do not set outer margins, which keeps spacing consistent and lets sections be reordered without re-tuning padding. Horizontal rails use matching negative margins so cards scroll to the screen edge on mobile while the first card stays aligned with the gutter.

`PartnersRow` is shared with the global, B2B, and consultancy pages. Its default `band` variant (continuous marquee) is unchanged; the homepage opts into `variant="card"`, which has no background and moves its logos side to side with CSS keyframes (`partners-sway`) only, so it needs no client JavaScript.

On phones and tablets the homepage header is rendered in normal flow (not `position: fixed`) and its spacer element is not rendered, so the header adds no reserved space under it. From `lg` upward the header is fixed and the spacer is unchanged.

## Client JavaScript boundaries

Static B2B deals, verified suppliers, partner logos, ecosystem links, mobile services, and desktop media cards are Server Components. Their content and CSS transitions do not require hydration. The shared `HomeSectionHeader` has no client state and is used by both Server and Client Components. `MobileHomeIntro` is a Client Component because it needs the router and the auth session; it renders the signed-out greeting until hydration completes so its server and first client markup match, and it is hidden from `lg` upward.

The homepage uses one mobile bottom navigation. Marketplace-specific navigation is dynamically loaded only by navigation variants that render it. The draggable WhatsApp utility is loaded when the browser becomes idle, with a timeout fallback, so it does not compete with initial rendering. The homepage video dialog is a separate client chunk loaded only after a visitor selects the video action.
