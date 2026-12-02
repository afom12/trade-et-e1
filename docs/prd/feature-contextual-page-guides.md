# Contextual First-Visit Page Guides

## Purpose

Authenticated Buyer, Supplier, and Admin workflows provide short contextual guides on the first visit to an important page. Guides reuse the existing spotlight component and never alter, submit, or trigger the underlying workflow.

## Behaviour

- A guide opens only when at least one configured target exists on the current page.
- Completion is stored locally using a versioned `te.tour.*` key.
- Each workflow page has an independent key, so completing one guide does not suppress another page's guide.
- On desktop (`lg` and wider) a floating help button (bottom left) replays the current page guide.
- On phones and tablets (below `lg`, where the bottom navigation shows) there is no floating button, because it covered page content. The guide is replayed from **Show Page Guide** in the account menu: the profile menu on the Buyer dashboard, and the account menu in the Supplier drawer footer and Admin sidebar. Starting the guide closes the open drawer or sidebar so the page behind it can be spotlighted. Menus trigger the guide with the `te:show-dashboard-guide` window event (`lib/dashboard-guide.ts`).
- Missing targets are skipped to support responsive layouts.
- Target discovery handles responsive display modes (`display: none` on mobile sidebars vs visible overview elements) by querying rendered elements with positive dimensions (`findVisibleElement`).
- Tour steps for seller overview dynamically spotlight visible overview page elements (`seller-post-product`, `seller-listings`, `seller-leads-inbox`, `seller-packages`, `seller-company-profile`, `seller-verification`), guaranteeing seamless onboarding on mobile viewports as well as desktop sidebars.
- Supplier page guides cover overview, product posting, listings, leads, requests, packages, profile, documents, and verification.
- Admin page guides cover overview, leads, users, roles, company verification, products, package configuration, subscriptions, and supplier access.
- The Buyer dashboard retains its multi-step guide for browsing, RFQs, request tracking, saved products, and seller onboarding.
- Client session identity and time-dependent greetings use a deterministic server snapshot so the guide-enabled dashboard hydrates without replacing server-rendered content.

## Package and Payment Safety

Package guide copy describes the existing hosted Stripe Checkout flow. The guide cannot start checkout, approve a subscription, or activate a package. Stripe package activation remains restricted to the verified payment webhook.

## Versioning

Increment the relevant guide key suffix only when its steps or workflow change materially. This intentionally presents the revised guide once to users who completed an older version.
