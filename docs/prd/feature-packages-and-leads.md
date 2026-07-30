# Feature PRD: Service Package Gating & Smart Lead Generation

## Overview
TradeEthiopia introduces a dual-layer monetization and lead acquisition engine:
1. **Service Package Gating**: Users must subscribe to a `ServicePackage` (Starter, Silver B2B, Gold Global) before requesting main platform services (e.g. RFQ, Supplier Contact, Escrow Protection).
2. **Smart Lead Capture**: A modal and API system to capture visitor item requests, names, phone numbers, and desired quantities for immediate sales team follow-up.

## Key Features
- **Public & Authenticated Lead Submissions**: Captures Name, Ethiopian Phone (+251/09/07), Item Wanted, Quantity/Amount, and Notes.
- **Account Dropdown Promotion**: Signed-in users see their package status in the account icon dropdown. Free users are invited to buy a package; subscribed users see their current package and an upgrade/manage CTA.
- **Service Package Tiers**: Active buyer and seller tiers, prices, durations, request limits, and benefits are managed in `/dashboard/service-packages` and rendered from live `ServicePackage` records.
- **Admin Lead Management Portal**: `/dashboard/leads` to track, filter by status (`NEW`, `CONTACTED`, `IN_PROGRESS`, `CONVERTED`, `CLOSED`), and call lead phone numbers.

## User Experience Flow
1. Visitor browses products/services or clicks "Service Packages".
2. Buyer dashboard users can pay for buyer sourcing packages by card through Stripe, or request sales-assisted approval.
3. Company owners/admins can pay for seller packages by card from the company dashboard, or request sales-assisted approval.
4. Successful Stripe payment activates the package automatically through the webhook.
5. Every customer-facing package catalog must load active `ServicePackage` records from the package APIs. Marketplace supplier-access prompts must not embed package IDs, names, prices, limits, or benefits in page source.
6. The public `/packages` catalog separates Local B2B and International B2B seller packages so each track reflects the current admin-managed catalog.
7. Marketplace supplier-access prompts display International B2B buyer packages, provide the existing Stripe card checkout and sales-assisted options, and replace payment actions with the validated active or pending subscription state.
8. Sales-assisted requests create pending subscriptions for `/dashboard/packages` admin approval.
9. Sourcing desk receives lead records in `/dashboard/leads` and contacts customers by phone/WhatsApp when a lead callback is submitted.
10. Administrators configure seller post limits and optional capabilities from `/dashboard/service-packages`. Supplier dashboards show resolved package capabilities, while protected APIs enforce listing limits and marketplace access server-side.
11. Admin package definitions and payment/subscription records provide separate Local B2B and International B2B filters. Stripe-validated purchases remain automatically active, while only offline `PENDING` requests require manual payment confirmation.
12. Public seller package payment requires authentication and an active owner/admin company membership matching the package track. Users without a company are routed through the corresponding onboarding flow and returned to `/packages`; users managing several eligible companies must choose which company owns the subscription.
13. Every online package-payment button uses hosted Stripe Checkout. A customer with an active, unexpired package for that service is shown the active coverage instead of another payment action; payment becomes available again after expiration.
14. Package catalogs are audience-specific: `/packages` displays seller membership packages, while supplier-access prompts and buyer dashboards display buyer sourcing packages. Every card-payment action uses the same hosted Stripe Checkout and webhook activation flow.
