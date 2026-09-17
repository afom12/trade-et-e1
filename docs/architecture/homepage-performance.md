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
| Latest B2B products | 12 | 60 seconds | `homepage-products` |
| Featured B2B products | 10 | 60 seconds | `homepage-products` |
| Verified suppliers | 12 | 120 seconds | `homepage-suppliers` |
| Featured promotions | All ordered featured records | 300 seconds | `homepage-promotions` |

Admin product, company-verification, company-profile, and promotion mutations mark only their associated cache tag stale. Next.js may serve the previous cached value while refreshing it in the background.

## Redis decision

Redis is not part of the initial homepage read path. The built-in Next.js cache is the preferred first layer. A shared Redis-backed cache handler should be considered only if the application is self-hosted across multiple instances, needs coordinated tag invalidation, or production measurements show repeated database pressure that the platform cache does not address.

PostgreSQL remains the source of truth in every deployment.

## Media delivery

Homepage Appwrite file-view URLs are converted to the Appwrite preview endpoint with bounded widths, WebP output, and explicit quality. These previews are delivered directly from Appwrite's image cache instead of being proxied again through the Next.js image optimizer.

Promotion videos never autoplay as below-the-fold backgrounds. Promotion artwork is rendered as the section background, and video metadata is requested only after a visitor opens the video dialog. This prevents large uploaded videos from competing with the hero and product images during initial load.

The first featured promotion returned by `displayOrder` is also supplied to the compact advertisement under Latest Products. Both placements therefore use the same admin-managed record and the `homepage-promotions` invalidation tag; no separate browser request or duplicate advertisement store is required.

The Latest Products feed queries approved International B2B, Local B2B/B2C, and African products in parallel, merges them by `createdAt`, and returns the newest twelve records. Each normalized item carries its source marketplace label and canonical detail URL. The merge is server-side and covered by the existing homepage product cache, so it adds no browser-side catalog requests.

Saved-product state is scoped to `app/(main)/marketplace/layout.tsx`; the homepage no longer hydrates that provider or checks saved-product access when it has no save controls.

## Client JavaScript boundaries

Static B2B deals, verified suppliers, partner logos, ecosystem links, mobile services, and desktop media cards are Server Components. Their content and CSS transitions do not require hydration.

The homepage uses one mobile bottom navigation. Marketplace-specific navigation is dynamically loaded only by navigation variants that render it. The draggable WhatsApp utility is loaded when the browser becomes idle, with a timeout fallback, so it does not compete with initial rendering. The homepage video dialog is a separate client chunk loaded only after a visitor selects the video action.
