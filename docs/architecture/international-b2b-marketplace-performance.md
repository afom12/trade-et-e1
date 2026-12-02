# International B2B Marketplace Performance

## Initial data delivery

The `/marketplace/b2b` route is a Server Component. It loads approved B2B products and the signed-out supplier-directory projection concurrently before rendering the interactive marketplace client.

- Approved products are cached for 60 seconds and reuse the existing `homepage-products` invalidation tag. Admin product mutations therefore invalidate both homepage and B2B marketplace product data.
- The public supplier projection is cached for 120 seconds and reuses the existing `homepage-suppliers` invalidation tag.
- The six newest approved International B2B demands are cached for 60 seconds and included in the initial render. Demand creation, moderation, closure, and supplier responses invalidate this cache.
- Appwrite product images are converted to width-bounded preview URLs before being serialized to the browser.
- Individual query failures return an empty collection so the rest of the marketplace can remain available.

Public supplier names and contacts remain masked in cached data. After an authenticated session is available, the browser requests the user-specific supplier response so subscription and grant entitlements are applied server-side. Signed-out visitors do not make that request.

## Client boundary

Interactive search controls, filters, carousels, authentication gates, and modal state remain in `B2BMarketplaceClient`. Lead capture, demand posting, demand feed, and package-selection components are dynamically imported so they do not all share the main marketplace client chunk. The demand feed receives initial server data and only makes a browser request after a supplier response or when embedded without initial data.

Product-card derivation is memoized across unrelated UI state changes. Marketplace card images use responsive `next/image` sizing, while lower resource, sourcing-highlight, and event sections use browser content visibility so off-screen layout and paint work can be skipped until needed.

The next optimization stage should split independent mobile, desktop, and below-the-fold sections into smaller client islands.

## Product catalog

The `/marketplace/b2b/products` route resolves its initial `q`, `search`, and `category` URL parameters on the server. It queries a 30-record page, category counts, and cursor metadata before rendering, so the catalog has no initial browser product request or loading skeleton.

- Catalog pages are cached for 30 seconds and share the admin product invalidation tag.
- The detailed-category index is cached for 60 seconds, avoiding repeated classification work for each visitor.
- Search and detailed-category selection are enforced in the database query boundary. Later interactive filter changes and cursor loads continue through the validated public form of the existing product endpoint.
- Catalog images use width-bounded Appwrite previews and responsive image sizing.
- The sourcing modal is loaded only when opened.

## Supplier directory and product detail

The signed-out `/marketplace/b2b/suppliers` response includes the cached, identity-masked supplier projection. It does not make an initial supplier API request. After an authenticated session resolves, the client requests entitlement-aware data so grants, profile access, messaging, and contact visibility continue to be enforced server-side. Searches also use that server-authorized endpoint.

Approved database products on `/marketplace/b2b/product/[id]` are queried and cached server-side for 60 seconds using the shared product invalidation tag. The client receives the product, gallery, supplier summary, and specifications in its initial payload rather than showing a database-loading screen. Main, thumbnail, and related-product images use responsive image sizing, while package and lead components are split into on-demand chunks.
