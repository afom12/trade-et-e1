# Feature: Local Marketplace Landing Page

## Summary

`/marketplace/local` is the Ethiopia-first consumer marketplace entry point. It presents local categories, seller benefits, featured products, Ethiopian brands, and buyer trust messaging in a compact responsive storefront.

## Experience

- A marketplace-specific two-row header provides search, marketplace context, seller onboarding, wishlist, notifications, cart, account access, and section navigation.
- The hero promotes verified Ethiopian businesses through local products, secure payments, and nationwide delivery.
- The page contains category shortcuts, promotional discovery cards, featured products, Ethiopian brand discovery, local-economy benefits, and buyer trust guarantees.
- Product wishlisting and hero indicators provide immediate client-side feedback.
- Desktop follows the supplied dense storefront composition. Tablet and mobile collapse navigation, cards, and product grids without horizontal page overflow.

## Content and Assets

- Hero artwork: `/public/local-marketplace-hero-v2.png`
- Product catalog images are local project assets, including `/public/wooden-coffee-table.png`.
- The local-economy banner uses `/public/ethiopia-flag-map.png`.
- Product and brand content is currently curated static presentation data. Backend catalog integration remains a separate feature.

## Route Behavior

- The page is public and does not require authentication.
- Seller calls to action lead to `/onboarding/local-ecommerce`.
- In-page navigation targets the corresponding landing-page sections.

## Product Detail Experience

- `/marketplace/local/product/[id]` uses the listing `track` to distinguish retail classifieds from Local B2B wholesale offers.
- Product-card selection from `/marketplace/local/wholesale/products` navigates
  to that permanent detail URL instead of opening an in-page modal, making
  Local B2B listings bookmarkable and shareable.
- Every Local B2B catalog card places a share action beside its direct-call shortcut. It shares the permanent detail URL through the native device share sheet and falls back to copying that URL when native sharing is unavailable.
- Local B2B detail pages display the wholesale listing's primary seller-entered location rather than concatenating it with a default city. New admin-created listings also inherit their city from the supplied location when no separate city is provided.
- The Local B2B seller wizard accepts up to eight product photos in one selection or drag-and-drop action. The first photo becomes the catalog cover, sellers can remove individual angles before submission, and every stored angle appears in the product-detail gallery.
- The public detail gallery presents one large active photo with previous/next controls, a current-photo counter, and a directly adjacent thumbnail strip for selecting each stored product angle.
- Local B2B details lead with a wholesale identity banner and group minimum order quantity, selling unit, listed price, supplier verification, and sourcing guidance into clear decision sections.
- Local B2B and retail contact actions call the listed phone directly through a `tel:` link, with no sign-in gate or inquiry form. Wholesale listings use supplier language while retail listings use seller language.
- Structured supplier inquiry forms remain exclusive to the International B2B product-detail experience.
- The gallery, saved-product control, share action, and direct phone/WhatsApp contact remain available on responsive layouts.
- Every marketplace product detail page (Local Marketplace, International B2B, African Marketplace, and Global Marketplace) includes a responsive, touch-friendly sliding carousel of related category products (`SlidingProductCarousel`). It provides hardware-accelerated momentum swipe, snap alignment, left/right navigation arrow controls, category links, condition/MOQ badges, and price indications.
- Wholesale safety guidance asks buyers to confirm a written quote, samples, supplier identity, lead time, delivery, and payment terms before committing to volume orders.

## Local B2B Wholesale Catalog Experience

- `/marketplace/local/wholesale/products` synchronizes with URL parameters
  (`category`, `q`, `location`) reactively when navigating from category sheets,
  search queries, or browser back/forward buttons.
- Category alias matching supports flexible naming conventions across database listings and UI labels (e.g. "Agriculture & Produce" / "Agriculture & Food", "Construction & Building" / "Construction & Materials", "Machinery & Equipment", "Textile & Apparel", "Chemicals & Materials", "Packaging & Printing", "Automotive & Transport", "Electronics & Technology").
- Loading states feature responsive skeleton pulse cards to communicate active data fetching.
- Empty states provide contextual feedback with options to reset category filters or post new wholesale inventory.
- The domestic Ethiopian B2B catalog is seeded with approved wholesale items across all 8 primary domestic industry categories, backed by `prisma/seed-local-b2b-products.ts`.
- **Strict Catalog Isolation**: Domestic wholesale products (`track:
  "B2B_WHOLESALE"`) are isolated from the consumer retail/classifieds catalog
  (`/marketplace/local/products`) and listed in the dedicated Local B2B catalog
  (`/marketplace/local/wholesale/products`). The public sync API enforces this
  using `track=B2C_RETAIL` versus `track=B2B_WHOLESALE`.

## Local B2B mobile catalog

The Local B2B product page follows the Local Marketplace mobile information
architecture: a compact discovery header, prominent search, horizontally
scrollable category controls, a concise results toolbar, and two-column product
cards. Wholesale-specific fields such as MOQ, unit, verified supplier, ETB
price, and supplier location remain visible.

The mobile navigation sliders button opens the active Local catalog's filter
drawer. On the consumer catalog it opens the full listing filters; on the Local
B2B catalog it presents wholesale category, supplier location, and result-sort
controls with reset and result-count actions. The drawer can be closed using
its close button or by tapping the backdrop.
- Mobile filtering uses swipeable, snap-aligned category and subcategory rails. Active selections appear as individually removable chips, category-specific attributes are grouped into expandable cards, and price, condition, and location remain collapsed until needed. Reset and live result-count actions stay pinned at the bottom of the filter drawer.
