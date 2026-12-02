# Homepage Ecosystem Navigation

## Purpose

The homepage ecosystem cards direct users to TradeEthiopia marketplaces and partner platforms.

## Desktop ecosystem destinations

| Card | Destination |
| --- | --- |
| Ethio-International Expo | `http://ethiointernationalexpo.com/` |
| TESBINN Training | `https://tesbinn.com` |
| Enisra Jobs | `https://enisra.com` |
| Import Export Deals | `/marketplace/b2b` |
| TEM E-Commerce | `/marketplace/local` |

## Responsive behavior

The matching TESBINN Training, Enisra Jobs, and Import/Export Deals shortcuts in the mobile homepage service grid use the same destinations as the desktop ecosystem cards.

External partner links navigate to their partner domains. Marketplace links remain internal Next.js routes.

## Business hubs

The homepage displays nine regional Business Hub cards. On desktop, the section is placed directly under the featured promotions / ad showcase section above the statistics bar; on mobile, it is positioned directly above the partner strip before the footer. Each card opens a reusable hub-routing page where the visitor selects a location, product/service/traveler category, and intent before confirming the Telegram handoff.

TradeEthiopia stores no chat or informal request content in this routing flow. Until a Telegram bot is available, the confirmation step generates a structured, hashtagged community post that the visitor can copy before joining the existing Telegram group. The visitor is instructed to paste it in the matching country topic, or General when that topic is unavailable. The final handoff requires acknowledgment of lawful-use, customs, airline, and import/export obligations before opening the Telegram invite in a separate tab.

The final action opens the existing TradeEthiopia Telegram community invite directly. Users copy the prepared request before joining, then paste it into the matching country topic or General. Selecting an `Other` location, product, or service reveals a required free-text field, and the visitor cannot continue until it contains a value.

The compact `Join our Community` action opens Telegram directly. As an alternative, `Support Post` opens WhatsApp for `+251 904 944 444` with the same structured request prefilled. The visitor reviews and sends the message in WhatsApp; TradeEthiopia does not send it automatically or store it. Both communication actions remain disabled until the visitor accepts the safety and compliance acknowledgment.

On both mobile and desktop, the cards display in a compact, one-row horizontal sliding rail with snap points, smooth scrolling, and desktop chevron navigation buttons. Cards feature compact dimensions (164px wide on mobile, 190px from the `sm` breakpoint) so visitors can quickly scan destinations without vertical page bloat. Regional graphics fill a fixed-height image area (`object-cover`, 100px mobile / 110px wider) at the top of each card.

## Homepage visual system

All homepage sections below the hero share one visual language so the page reads as a single product. This applies to mobile, tablet, and desktop.

| Element | Specification |
| --- | --- |
| Typeface | Plus Jakarta Sans (homepage only), Geist fallback |
| Page background | `#f4f5f7`; content sits on white cards |
| Gutter | 16px mobile (header, intro, hero, sections and rails all align to it), 24px from `sm`, 40px from `lg`, max content width 1500px |
| Section spacing | 28px mobile and from `sm`, 32px from `lg`, set once by `app/(main)/page.tsx`; 14px between a section header and its content on mobile |
| Type scale (mobile / from `sm`) | Section title 18px / 19px, eyebrow 10px / 10px, "See all" link 13px / 12.5px, card name 13px / 13px, price 14.5–15px / 14–15px, supplier and minimum-order lines 10.5px / 10–11px, badges at least 10px, service labels 10.5px / 11.5px. No homepage text on phones is smaller than 10px. |
| Section header | Optional uppercase eyebrow (`#5a6e60`), bold title, green "See all" link, rendered by `HomeSectionHeader`. Two opt-in, phone-only options (below `sm`): `phoneDescription` (one short grey line under the title) and `actionStyle="arrow-on-phones"` (the "See all" link becomes a 40px round white arrow button with the same accessible name; from `sm` it is the text link again). Only Featured B2B Wholesale Deals uses them. |
| Cards | White, 1px `#edf0ee` border, 20px radius on phones (22px from `sm`), soft shadow (slightly deeper on phones), 11:10 image area; rail cards are 164px wide on phones |
| Banners | Dark `#141d17` surface, 24px radius on phones (26px from `sm`), lime `#b8f249` accent, with a lime disc bleeding off the top-right corner on the Sell banner. On phones the Sell banner is compact (at least 118px tall, 18px vertical padding): the copy uses about 74% of the width, the title is 17px semibold (bold 18px from `sm`), "Become a supplier →" is 12px bold white, and the lime disc is 104px (156px from `sm`). |
| Primary action | `#124b30`, hover `#18603e`, rounded 9–14px |
| Product cards | Supplier line with verified check, bold name, bold price with unit, minimum order, square action button |

Mobile screen order, top to bottom: header (logo, notifications, cart, menu), `MobileHomeIntro`, hero card, Browse services, the "Can't find what you need?" request callout, Latest Products with the Sell banner, B2B deals, promotions, Business Hubs, partners, footer, and the fixed bottom tab bar.

Section notes:

- **Header (mobile, homepage only):** the header is not fixed on phones and tablets: it is in normal page flow, shares the page background (`#f4f5f7`), and scrolls away with the page (60px tall, 16px gutter). It shows the logo and the "TradeEthiopia" wordmark on the left (no tagline; the logo still links to `/`). Signed-out visitors always see the wordmark; signed-in visitors see it from 340px wide (the profile avatar adds a third round button), and narrower phones show the logo alone. On the right are two round white 40px buttons: notifications and cart (links to `/global/cart` and shows the same item count the global marketplace header uses, as a lime badge), plus the profile avatar when signed in. There is no menu button in the mobile homepage header: the navigation drawer is opened from the menu button beside the search (see the opening block). The left hamburger and the inert Messages button are not rendered on the homepage; Messages remains in the bottom tab bar. The logo image has an opaque white square, so it uses `mix-blend-multiply` on the grey background. From `lg` upward the homepage keeps the fixed two-row header with wordmark, tagline, and search. Every other page keeps the existing header, fixed on all sizes. The switch is `isHomePage` in `components/navigation.tsx`.
- **Opening block (mobile, `MobileHomeIntro`):** a greeting ("Good morning / Good afternoon / Good evening, {first name}" for signed-in visitors, by the visitor's local clock: before 12:00, before 17:00, otherwise evening; "Welcome to TradeEthiopia" for everyone else), the headline "What does your business need today?" (27px), and a 48px search field with a matching 48px dark-green menu button (`Menu` icon, accessible name "Open navigation menu"). The time-based greeting is computed only after hydration, so the server and first client render are identical (both show "Welcome to TradeEthiopia"). The search input uses 16px text so iOS Safari does not zoom the page when it is focused. Searching with a non-empty query opens `/global/products?q=…` (the destination the header search used on the homepage); an empty query does nothing. The menu button opens the header's standard navigation drawer (marketplaces, sister platforms, sign-in). It replaced the former filters shortcut (`/marketplace/local/products?panel=filters`), which remains available on the marketplace pages; the icon was changed to a menu icon so the button does not promise filters. Because the drawer's state lives in `Navigation`, the button dispatches a window event (`openNavigationMenu()` / `OPEN_NAVIGATION_MENU_EVENT` in `lib/navigation-menu-events.ts`) that `Navigation` listens for. Because the homepage now owns the search, the header's mobile search row is suppressed on `/` via `showMobileNavSearch` (the header spacer already shrinks when the row is hidden). Desktop keeps the header search.
- **Hero card (mobile):** a taller card (at least 292px, 320px from `sm`; 26px radius) over the trade-network globe photo. The outlined "Secure Trade Assurance" chip (from the existing trust badge) is pinned to the top so the photo stays visible; the headline, tagline, and buttons are anchored to the bottom on a deep-green fade rising from the bottom edge (`#0b2419`), with a light wash on the left. The headline is 26px: "Ethiopia's All-in-One" in white and "Digital Trade Ecosystem" in a lime-to-mint gradient (`#d4f98a` → `#b8f249` → `#6ee7b7`), echoing the desktop hero's highlighted line. The existing "Buy. Sell. Connect. Learn. Grow." tagline follows, then a lime "Explore Marketplace" button and a secondary glass "Join to Sell" / "Start Selling" button, both 44px tall; they share one row and fill it (each sized to its label, `flex-auto`) and stack full-width when the row is too narrow (below about 380px). The long introduction paragraph was removed. The desktop hero is unchanged.
- **Browse services (mobile):** the ten service shortcuts sit in one swipeable row under a "Browse services" header with a "View all" link to `/services`. The row bleeds to the screen edge so the next tile peeks in (about 4.5 tiles visible on a 390px phone), snaps tile by tile, and has a small scroll-progress track centered below it (brand green on `#dfe5e2`, hidden when every tile already fits). Order: the trade features first (Local Products, Africa Marketplace, Global Marketplace, B2B Trade, Import/Export Deals), then the sister brands (TESBINN Training, TradeEx TV Media, Enisra Jobs, BunaTale Coffee), then More Services. Every tile shares one style: a 60px (64px from `sm`) white rounded square with a hairline `#e6ebe8` border and a soft shadow, 74px item width (84px from `sm`), 11px labels. Line icons are monochrome in the brand green `#124b30` (stroke 1.6), not per-service colors: Local Products (`Store`), Africa Marketplace (Africa outline from `components/icons/africa-icon.tsx`), Global Marketplace (`Earth`), B2B Trade (`Building2`), Import/Export Deals (`Container`), More Services (`LayoutGrid`). Brand logos (TESBINN, TradEx TV, Enisra, BunaTale) are image files shown at 34px and must not be restyled or replaced. Destinations are unchanged. The component (`MobileServiceGrid`) is a client component only for the progress track.
- **Request callout (mobile, `MobileRfqCallout`):** one compact light-green card under Browse services: a dark-green clipboard tile, "Can't find what you need?", "Post a request and get quotes from verified suppliers", and a round arrow button. The whole card is one link to the Request for Quotation form `/demands/new`. Posting a request requires an account (`POST /api/demands` uses `requireAuthApi`), so signed-out visitors (and every visitor before hydration) are sent to `/sign-in?callbackUrl=%2Fdemands%2Fnew` and return to the form after signing in; signed-in visitors go straight to the form. The copy only restates what the RFQ form itself promises; do not add counts or personalised claims (such as "6 frequent items") that the platform cannot back with data.
- **Verified Suppliers (mobile, `MobileVerifiedSuppliers`) — currently not shown:** hidden on phones and tablets for now by product decision (not rendered from `app/(main)/page.tsx`); the component is kept and still exported, and the desktop Verified Suppliers column is unchanged. To restore it, render `<MobileVerifiedSuppliers companies={suppliers} />` after the request callout. When shown, it shows the same verified companies the desktop Verified Suppliers column shows (already loaded by `getHomepageData`, up to 12, trust-badge companies first) in a swipeable rail of 156px cards (180px from `sm`): initials avatar with an amber star for trust-badge (featured) suppliers, a green "Verified" pill, the company name (two lines), its business track ("Local e-commerce", "International B2B", "Global trade"), and city and country. The header has a "Featured" eyebrow and a "See all" link; every card and "See all" open the supplier directory `/marketplace/b2b/suppliers` (there is no public per-supplier page). The section is not rendered when there are no verified suppliers.
- **TradEx TV (desktop card; mobile banner not shown):** the desktop card uses the standard card surface, copy, and the `https://www.tradextv.com` destination. On phones and tablets the TradEx TV banner is not rendered; TradEx TV stays reachable from the "TradeEx TV Media" tile in Browse services. The banner component (`MobileTradexBanner`) is kept and still exported so it can be restored by adding it back to `app/(main)/page.tsx`. Its design is a two-column card: on the left a "TradEx TV" chip with the TradEx logo in a white circle, the headline, the "Business. Information. Growth." tagline, and a solid white "Watch now" button; on the right a rounded studio thumbnail (`/images/tradex-tv-preview.png`, about a third of the card width, matching the text column height) with a centered play button. The thumbnail links to the same destination and is hidden from assistive technology so the link is announced once.
- **Latest Products ("Recommended for you"):** the rail bleeds to the screen edge on mobile and tablet and aligns to the gutter on desktop. Its heading keeps the accessible name "Latest Products".
- **Featured B2B Wholesale Deals:** uses the product-card pattern with the quality badge bottom-left, supplier phone top-right, category label, and a quote action. The whole card links to the product page; the quote button is a visual affordance on that link, so there are no nested links. The "See all" link opens `/marketplace/b2b/products`. Trust indicators render as pills under the rail and wrap from `sm`.

  On phones (below `sm`) the section follows a "deals" layout; tablet and desktop are unchanged:
  - **Header:** a one-line subtitle "Bulk offers from verified exporters." under the title, and "See all" as a round arrow button vertically centered on the title block.
  - **Card width:** `calc((100vw - 28px) / 1.85)`, so one full card and most of the next are visible (about 196px on a 390px phone, 179px on 360px, 158px on 320px), with a 12px gap and 20px between the header and the rail.
  - **Image:** 3:2. The quality badge is a dark-green uppercase chip at the top-left and the supplier phone a dark glass pill at the bottom-left.
  - **Body (14px padding):** grey uppercase category, 14px medium product name with two lines reserved so every card lines up, and the supplier with the green check. Then a divider, the price (15px bold) with an "MOQ …" pill under it, and a full-width outlined "Request a quote →" button (a visual affordance on the card link, so still no nested links). The tablet/desktop price row with the square quote icon is hidden on phones.
  - **Trust indicators:** plain icon + label items (no pill border or background) in one swipeable row under a thin divider.

  This phone subtitle is a single short line; do not reintroduce the long description paragraph that was removed from this section.
- **Featured promotions:** admin-managed content is unchanged; only its surface (dark green-black, lime accent, 22px radius) follows the new system.
- **Explore Business Hubs and ecosystem cards:** render as cards on the page background instead of full-width white bands. The ecosystem cards no longer apply a staggered hover transition delay.
- **Partners strip:** on phones and tablets it sits in a white rounded card (22px radius, 16px padding) so the last block before the footer looks finished; from `lg` it has no card background, border, or shadow, so the "Our Partners & Collaborators" label and the logos sit directly on the page background (logos use `mix-blend-multiply` so logo images with a white background blend in). The logos glide side to side: they travel to the far end of the strip and back, one way in 32 seconds with ease-in-out, pausing on hover, and they do not animate when the visitor prefers reduced motion. The motion is CSS-only (`.partners-sway` in `app/globals.css`, using a container query so the track stops exactly when the last logo reaches the edge), so the strip stays a Server Component. Other pages that use `PartnersRow` keep the original continuous right-to-left marquee.
- **Verified Suppliers (desktop):** a card with a "Featured" eyebrow, "See all" link, and a green check for verified companies.

Copy kept short on purpose. These long descriptive texts were removed from the homepage, and new sections should not reintroduce them:

- the hero introduction paragraph (mobile) and the "Promote Your Business to Millions!" line on the TradEx banner;
- the Featured B2B Wholesale Deals description paragraph, and "in 200+ Countries" from the escrow trust pill (it now reads "Escrow Trade Assurance");
- the two-line description on each Business Hub card (hub descriptions remain in `features/home/data/business-hubs.json`);
- the second line of the Verified Suppliers empty state;
- the newsletter blurb and the brand tagline in `MarketplaceFooter`. The footer is shared by every marketplace page, so this change applies site-wide.

On phones, admin-managed promotion content is shortened in layout only: the subtitle is clamped to two lines, the long feature list and the large play button are hidden, and the specification list becomes a two-column grid. The full content is still shown from the `sm` breakpoint, and nothing is removed from the promotion record.

Stable test hooks that must be preserved: the headings "Latest Products", "Featured B2B Wholesale Deals", and "Explore Business Hubs"; `data-testid="business-hubs-rail"` (10 list items); and `data-testid="managed-homepage-ad"` with `data-promotion-id`.

## Homepage performance requirements

- Homepage product queries must use bounded result sets sized for the rendered sections; the page must not download the full public catalog.
- Products, verified suppliers, and promotions must be included in the server-rendered response without requiring browser-side API requests.
- Product and promotion imagery must use the Next.js image pipeline so responsive AVIF/WebP variants and the configured image cache are used.
- Static homepage sections must remain Server Components unless browser state or event handling is required.
- Public promotional content may be cached at the edge for five minutes and served stale while it is revalidated. Admin changes can therefore take up to five minutes to appear on the public homepage.
- The active promotion with the lowest `displayOrder` controls the compact advertisement below Latest Products, including its badge, optional title/highlight, poster, video, CTA label, and CTA destination. The compact card intentionally omits the promotion description to preserve its reduced height; the full promotional showcase can still display that description. When no promotion is featured, the compact advertisement is hidden.
- Latest Products is a curated cross-marketplace feed. It combines only approved International B2B, Local B2B, Local B2C, and African records explicitly marked Latest, orders them by listing creation time, and links every card to its source marketplace detail page.
- Source badges use compact, single-line marketplace names; International listings display exactly `International B2B` without wrapping.
- Promotional video playback treats media removal during modal close, slide changes, or navigation as an expected cancellation. Interrupted `play()` promises do not surface as runtime errors, and browser autoplay restrictions still fall back to muted playback.
