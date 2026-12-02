# PRD Docs

Store product requirements and feature-level behavior here.

The African product catalog preserves server-rendered product data while its
URL-driven search, filtering, and pagination controls hydrate within a React
Suspense boundary. This allows the route to prerender while the client reads
query parameters with Next.js navigation hooks.

Implemented feature documents:
- [Google Analytics](./feature-google-analytics.md)
- [Local Marketplace Landing Page](./feature-local-marketplace-landing.md)
- [Enterprise Bank Transfer & Proforma Invoices](./feature-enterprise-bank-transfer.md)
- [Package Purchase Policy: Upgrade-Only, Renewals, No Double Payment](./feature-package-purchase-policy.md)
- [Customer-Facing Trust Claims](./feature-trust-claims-policy.md)
- [Aviation & Aircraft Sector Hub](./feature-aviation-hub.md)

Suggested files:
- `mvp-scope.md`
- `feature-<name>.md`
- `release-criteria.md`
