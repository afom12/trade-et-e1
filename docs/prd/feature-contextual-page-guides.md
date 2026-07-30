# Contextual First-Visit Page Guides

## Purpose

Authenticated Buyer, Supplier, and Admin workflows provide short contextual guides on the first visit to an important page. Guides reuse the existing spotlight component and never alter, submit, or trigger the underlying workflow.

## Behaviour

- A guide opens only when at least one configured target exists on the current page.
- Completion is stored locally using a versioned `te.tour.*` key.
- Each workflow page has an independent key, so completing one guide does not suppress another page's guide.
- The persistent help button lets the user replay the current page guide.
- Missing targets are skipped to support responsive layouts.
- Supplier page guides cover overview, product posting, listings, leads, requests, packages, profile, documents, and verification.
- Admin page guides cover overview, leads, users, roles, company verification, products, package configuration, subscriptions, and supplier access.
- The Buyer dashboard retains its multi-step guide for browsing, RFQs, request tracking, saved products, and seller onboarding.
- Client session identity and time-dependent greetings use a deterministic server snapshot so the guide-enabled dashboard hydrates without replacing server-rendered content.

## Package and Payment Safety

Package guide copy describes the existing hosted Stripe Checkout flow. The guide cannot start checkout, approve a subscription, or activate a package. Stripe package activation remains restricted to the verified payment webhook.

## Versioning

Increment the relevant guide key suffix only when its steps or workflow change materially. This intentionally presents the revised guide once to users who completed an older version.
