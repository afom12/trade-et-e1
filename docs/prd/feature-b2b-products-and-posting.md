# Feature: B2B Product Posting & B2B Product Management

## International B2B marketplace delivery

- The International B2B marketplace includes its initial approved-product catalog and masked public supplier directory in server-rendered HTML.
- Signed-out visits do not require browser requests to the admin-products or supplier-directory APIs for initial content.
- Supplier identity and contact visibility remains enforced server-side. Authenticated visitors may refresh the supplier directory after session resolution to apply package and grant entitlements.
- Public marketplace product and supplier data may be cached briefly and shares invalidation tags with the corresponding admin mutation flows.
- The initial approved RFQ feed is server-rendered; it must not wait for a browser API request. RFQ mutations invalidate the public feed cache.
- The dedicated International B2B product catalog server-renders its first 30 products for URL search/category filters and supplies cursor metadata for additional pages.
- International B2B listings (`/marketplace/b2b` and `/marketplace/b2b/products`, including load-more via `GET /api/admin/products?marketplace=INTERNATIONAL_B2B`) are ordered newest first (`createdAt desc, id desc`), so a seller's approved post appears at the top right after posting. `isFeatured`/`isLatest` no longer push older products ahead on these pages; admin views keep the `isLatest`-first order.
- The signed-out supplier directory must render a server-provided masked projection; authenticated supplier identity and contact access remains entitlement-aware and server-authorized.
- Approved database product-detail pages must render product facts and images in the initial server response without an initial browser product request.
- Product cards on the main B2B marketplace and dedicated catalog, plus the primary image on B2B product-detail pages, display the listing's supplier phone number in a responsive pill overlapping the lower image edge. Long or multiple contact values truncate within the available width, with the complete value available as accessible label and hover text.
- The product-detail **Contact Supplier** action always opens the shared lead form with the exact product title, quantity, product ID, and supplier routing context. Authentication or buyer-package requirements are explained within the form at submission time with a direct next-step action rather than making the button appear inactive.
- The International B2B product catalog and B2B product detail pages provide a **Share Product** action that bundles the direct product link together with a rich detail caption (product name, description, price, MOQ, supplier name, origin location, category, and verified badge) for 1-click clipboard copying, WhatsApp, Telegram, or native device sharing.

## Overview

High-performance product posting and admin B2B product moderation workflow. Engineered for sub-50ms canvas image compression, zero-latency optimistic status updates, 1-click preset listing generation, and multi-select bulk actions.

---

## Key Components & Routes

### 1. Product Posting Page (`/add-listing`)
- **Location**: `app/(main)/add-listing/page.tsx`
- **Capabilities**:
  - **Sub-50ms Canvas Image Optimizer**: Resizes uploaded images on device canvas to lightweight JPEG/WebP format before submission.
  - **1-Click Fast Presets**: Pre-fills product details for common Ethiopian export commodities (Coffee, Sesame, Pulses, Textile) in 1ms.
  - **Live Preview Card**: Renders real-time visual representation of how the listing appears on TradeEthiopia B2B Marketplace.
  - **Optimistic State Feedback**: Provides immediate submit state transitions without full-page reloads.

### 2. Supplier Dashboard: Post Product Wizard (`/mydashboard/international-b2b/post-product`)
- **Location**: `app/(userDashboard)/mydashboard/international-b2b/(dashboard)/post-product/`
- **Access**: Requires authenticated supplier with active International B2B company membership
- **Marketplace first** (`/mydashboard/seller/post-product`, reached from the sidebar's **Post Product**): the page asks **Where do you want to post?** with all five Package Manager marketplaces: International B2B, Africa Regional, Global Market, Local B2B Wholesale and Local Market. The form appears only after a choice; **Change marketplace** goes back. `?tab=international|africa|global|local|retail` opens one directly (`wholesale` still means Local B2B) and the choice is written back to `?tab=`. Posting rules (`buildMarketplaceOverviews` in `lib/seller-package-display.ts`):
  - International B2B and Local B2B follow their track's access, exactly as the create APIs do. A Local Market package unlocks Local B2B posts, as defined in `TRACK_MARKETPLACES`.
  - Africa Regional and Global Market also need their own active package, which is what shows the posts there. Their posts are `B2bProduct` listings (the same form, named for the marketplace) tagged with the marketplace in `marketplaces`. Since 2026-10-14, every marketplace has its own post limit: the sum of its own live packages, as in Package Manager. Nothing is shared with International B2B.
  - Local Market retail ads are package-only (2026-10-14). Posting needs an active package covering `LOCAL_SHOP`, and the sum of those packages' `maxListings` caps live retail ads (approved or pending, and not expired). Archived ads don't count. Local B2B access never unlocks retail ads. The card shows posts left, "Package required", "Awaiting payment confirmation" or "Package expired", the same as the other marketplaces. Since 2026-10-14, Local Market posts the same way as the other marketplaces. It uses the in-page Post Product form (the local form, where quantity is optional) and a "My posts" list. Ads are saved through `/api/company/local-products` with `marketplace: "LOCAL_SHOP"` as `B2C_RETAIL` listings that run for 30 days. My Listings has a Local Market tab. The public `/marketplace/local/post` classifieds page still works.
  - A locked marketplace shows its package gate (pending, expired or none). See `docs/prd/entitlement-enforcement-spec.md`.
- **My packages panel**: Post Product is two columns, with the chooser or form on the left and a sticky **My packages** panel on the right (below the content on mobile). `SellerPackagesPanel` has one card per marketplace. Each card shows:
  - posts left out of the allowance (`maxListings` minus APPROVED + PENDING listings, the same count the create APIs enforce), with a progress bar;
  - which marketplaces share that allowance ("Shared with Africa Regional & Global Market"; Local B2B with Local Market);
  - the expiry date and days left (amber within 7 days);
  - the packages covering that marketplace: active (posts, days left), awaiting payment, and the 3 most recently expired. These include legacy `UserSubscription` and Package Manager subscriptions; a package covering several marketplaces is listed under each.
  The card also warns when every post is used or the package expires soon. A locked marketplace shows "Get a package" or "Renew package". The marketplace being posted to is highlighted ("Posting here"); clicking another card switches to it. Data comes from `getSellerPackageOverview` (`lib/seller-package-overview.ts`), with dates formatted on the server. `PackageAccessRefresh` reloads it on window focus, every 15 s while a package awaits activation or a term has ended, and after a post is created, archived, restored or deleted (`seller-packages:changed`, `lib/seller-packages-events.ts`). Display only: the create APIs still enforce posting access.
- **Listing limit**: When every post is used, the form is replaced by a notice linking to My Listings (archiving frees a slot) and Packages (post limits from active packages add up).
- **My Listings marketplace filter** (`/mydashboard/seller/listings`, updated 2026-11-12): `ListingsMarketplaceFilter` shows one chip per marketplace the business country allows (Ethiopia: Local B2B, Local Market, International B2B, Africa Regional, Global Market; elsewhere the last three), each with the number of the seller's products on it. Local B2B and Local Market render `ListingsPanel kind="local"`; International B2B, Africa Regional and Global Market render `kind="b2b"`. Africa Regional always lists its posts (it has the free trial); Global Market does when the company has a live Global package or posts there.
  - **Opening tab** (`lib/listings-default-marketplace.ts`): a `?marketplace=` link opens that tab. Otherwise, including the phone's bottom **Listings** button, the usual tab (Local B2B in Ethiopia, International B2B elsewhere) opens when it has products, else the marketplace with the most products, so the page never opens on an empty tab while products exist elsewhere.
  - **Empty tab with products elsewhere**: "No products on *X* yet. Your products are here:" with one button per marketplace ("Local Market · 2 →").
  - **No products at all**: "Start selling on *X*", a one-line reason (free posts left, a package needed, or a few minutes to post), **Post your first product**, and three steps: add photos and details, we review it, buyers contact you.
  - **Free trial**: the list APIs return `quota.trial` (`{ status, endsAt }`). While it is active, posting is not locked and approved posts count as visible without a package; the panel shows "Free trial · *N* of *M* free posts left" with the end date. Used up: "You've used your *M* free trial posts"; ended: "Your free trial has ended".
- **Africa marketplace visibility of seller posts**: An Africa B2B package unlocks the International posting track, so its posts are stored as `B2bProduct`. `lib/africa-seller-products.ts` selects APPROVED `B2bProduct` rows made for `AFRICA_B2B` (or legacy rows with no marketplace) whose company has an ACTIVE, unexpired Package Manager subscription covering `AFRICA_B2B`. International B2B listing pages exclude posts made only for Africa or Global. `/marketplace/africa` and `/marketplace/africa/products` list them before the admin-managed `AfricaProduct` catalog (country and flag come from the company's `countryCode`, category from `B2B_CATEGORIES`). `/marketplace/africa/product/<id>` redirects these ids to `/marketplace/b2b/product/<id>`. Create, edit, archive, restore and delete in `/api/company/b2b-products` revalidate the Africa caches; package activation and expiry take effect within the 60-second cache window. No schema change. `?marketplace=<CODE>` selects a chip and the legacy `?tab=local|international` still works; the selection is written back to the URL.
- **Global Market visibility of seller posts**: Same model as Africa. `lib/global-seller-products.ts` selects APPROVED `B2bProduct` rows whose company holds an ACTIVE, unexpired Package Manager subscription covering `GLOBAL_MARKET` (`marketplaceSellerProductWhere` in `lib/africa-seller-products.ts`). The `/global` page shows up to 12 of them, newest first, in an "Export-ready products on Global Market" section that is hidden while there are none. They load from `GET /api/marketplace/global/seller-products` and open on `/marketplace/b2b/product/<id>`. The list is cached for 60 s (tag `global-marketplace-seller-products`) and revalidated by every create/edit/archive/restore/delete in `/api/company/b2b-products`. My Listings shows these posts under the Global Market chip while the company holds a live Global package. No schema change.
- **My posts**: Below the form, **My posts** reuses `ListingsPanel` so sellers can edit, archive, restore and delete posts — including admin-approved ones — without leaving the posting section. Editing an approved post returns it to PENDING for re-review (unchanged API behaviour).
- **Capabilities**:
  - **4-Step Wizard Flow**: Product Details → Pricing & Logistics → Images & Contact → Review & Submit
  - **Step 1 — Product Details**: Product name, description, quality grade selector (Grade 1/2/3, Premium, Standard, Organic Certified), category dropdown (Coffee, Oilseeds, Pulses, Spices, Leather, Textiles, Minerals, Machinery, etc.)
  - **Step 2 — Pricing & Logistics**: Price with USD/ETB/EUR currency selector, supply quantity, payment terms (LC, TT, Escrow, CAD, Negotiable), destination port/city, origin location
  - **Step 3 — Images & Contact**: Browse or drag-and-drop JPEG, PNG or WebP images up to 10 MiB each via `/api/upload` (Appwrite Storage). International B2B accepts one cover photo; Local B2B accepts up to eight. Drops remain available after adding a photo. Completed uploads are retained if a later photo fails. The form shows storage/session errors, permits retrying the same file, and waits for uploads before continuing. Contact phone is required; contact email is optional.
  - **Step 4 — Review & Submit**: Full marketplace preview card showing how the product will appear, submission to `/api/company/b2b-products`, success state with "Post Another" / "View Listings" CTAs
  - **Validation**: Inline field-level validation with error states per step
  - **Responsive**: Full-width stacked layout on mobile, 2-column grids on desktop
  - **Theme**: Emerald/green B2B accent colors, glassmorphic card containers, progress stepper with connecting lines

### 3. Admin B2B Product Management (`/dashboard/products`)
- **Location**: `app/(dashboard)/dashboard/products/page.tsx`
- **Capabilities**:
  - **Zero-Latency Optimistic UI**: Status toggles (`Approve`, `Reject`, `Delete`) update the table and KPI counters instantly (0ms lag) before background network requests complete.
  - **Multi-Select Bulk Actions**: Checkbox selection for multi-product bulk approval, rejection, or deletion.
  - **KPI Metric Highlights**: Real-time counter widgets for Total B2B Products, Active/Approved, Pending Review, and Rejected listings.
  - **Multi-Marketplace Track Switcher**: Filters between Global B2B Exports, Local Ethiopian B2B Wholesale, and Retail B2C listings.
  - **Real-Time Debounced Search**: Instant text search across product titles, supplier phone numbers, emails, and quality parameters.
  - **Ordering and review queue (2026-11-12)**: sorted with Needs review first by default, with a review banner, one-click Approve/Reject on pending rows, and a Posted column. See `docs/prd/feature-admin-dashboard.md`.

---

## API Integration

- `POST /api/company/b2b-products`: Supplier-side product creation with company membership validation, listing cap enforcement. Posts are `APPROVED` (live) when the company's active package grants posting and marketplace visibility for the track; otherwise `PENDING` for admin review.
- `GET /api/company/b2b-products`: Retrieves company's B2B product listings.
- `PATCH /api/company/b2b-products`: Updates product attributes, keeps approved and pending listings live under an active package (otherwise back to PENDING); rejected and archived listings keep their status. Restore follows the same rule.
- `DELETE /api/company/b2b-products`: Removes product listing (requires company manager role).
- `POST /api/upload`: Authenticated upload to Appwrite Storage, split into requests of at most 5 MiB. A successful response contains the stored URL; failures never return a placeholder as if upload succeeded. See `docs/api/file-uploads.md`.
- `POST /api/admin/products`: Admin-side product posting and database insertion.
- `GET /api/admin/products`: Admin retrieval with category, status, and search filters.
- `PATCH /api/admin/products`: Admin status updates (`APPROVED`, `PENDING`, `REJECTED`).
- `DELETE /api/admin/products?id=<id>`: Admin product deletion.

---

## Mobile Navigation & Sliding Category Rail

- **Export Sectors Rail**: The mobile catalog view at `/marketplace/b2b/products` renders a horizontal category quick-navigation strip (`data-testid="b2b-mobile-categories"`).
- **Professional Spacing**: Container spacing provides generous edge clearance (`px-4 sm:px-6 pt-3 pb-2.5`) with no negative margin offset (`-mx-3.5` removed), preventing edge clipping on mobile screens.
- **Centrally Aligned Category Pills**: Category buttons use symmetrical `inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5` styling with centered icons and category labels.
- **Quick Reset & Return Controls**: When a non-default category is active, both an inline header "Reset" button and an active category return pill allow 1-tap reset to "All Categories".

