# Feature PRD: Service Package Gating & Smart Lead Generation

## Overview
TradeEthiopia introduces a dual-layer monetization and lead acquisition engine:
1. **Service Package Gating**: Users must subscribe to a `ServicePackage` (Starter, Silver B2B, Gold Global) before requesting main platform services (e.g. RFQ, Supplier Contact, Escrow Protection).
2. **Smart Lead Capture**: An authenticated modal and API workflow that captures registered buyers' item requests, phone numbers, and desired quantities for immediate supplier and sales-team follow-up.

## Key Features
- **Registered Lead Submissions**: Visitors must create an account or sign in before submitting. Account identity supplies the authoritative name and email; the form captures Ethiopian Phone (+251/09/07), Item Wanted, Quantity/Amount, and Notes.
- **Account Dropdown Promotion**: Signed-in users see their package status in the account icon dropdown. Free users are invited to buy a package; subscribed users see their current package and an upgrade/manage CTA.
- **Service Package Tiers**: Active buyer and seller tiers, prices, durations, request limits, and benefits are managed in `/dashboard/service-packages` and rendered from live `ServicePackage` records.
- **Admin Lead Management Portal**: `/dashboard/leads` to track, filter by status (`NEW`, `CONTACTED`, `IN_PROGRESS`, `CONVERTED`, `CLOSED`), and call lead phone numbers.

## User Experience Flow
1. Visitors may browse products and services. Starting an inquiry requires sign-up or sign-in, after which they return to the originating page.
2. Buyer dashboard users can pay for buyer sourcing packages by card through Stripe, or request sales-assisted approval.
3. Company owners/admins can pay for seller packages by card from the company dashboard, or request sales-assisted approval.
4. Successful Stripe payment activates the package automatically through the webhook.
5. Every customer-facing package catalog must load active `ServicePackage` records from the package APIs. Marketplace supplier-access prompts must not embed package IDs, names, prices, limits, or benefits in page source.
6. The public `/packages` catalog separates Local B2B and International B2B seller packages so each track reflects the current admin-managed catalog.
7. Marketplace supplier-access prompts display International B2B buyer packages, provide the existing Stripe card checkout and sales-assisted options, and replace payment actions with the validated active or pending subscription state.
8. The package-card **Contact Sales / Request Callback** action creates a pending subscription for `/dashboard/packages` admin approval. Buyer requests belong to the signed-in user; seller requests require selecting an eligible company owned or managed by that user. The separate sourcing-desk contact form remains available for general enquiries.
   A pending buyer request does not hide payment: access-lock prompts and the matching package card continue to offer secure card checkout. Successful Stripe confirmation promotes the pending record to active access, while the callback action is hidden to prevent duplicate requests.
9. Sourcing desk receives lead records in `/dashboard/leads` and contacts customers by phone/WhatsApp when a lead callback is submitted.
10. Administrators configure seller post limits and optional capabilities from `/dashboard/service-packages`. Supplier dashboards show resolved package capabilities, while protected APIs enforce listing limits and marketplace access server-side.
11. Admin package definitions and payment/subscription records provide separate Local B2B and International B2B filters. Stripe-validated purchases remain automatically active, while only offline `PENDING` requests require manual payment confirmation.
12. Public seller package payment requires authentication and an active owner/admin company membership matching the package track. Users without a company are routed through the corresponding onboarding flow and returned to `/packages`; users managing several eligible companies must choose which company owns the subscription.
13. Every online package-payment button uses hosted Stripe Checkout. A customer with an active, unexpired package for that service is shown the active coverage instead of another payment action; payment becomes available again after expiration.
14. The buyer dashboard provides a Payments & Subscriptions area showing buyer-only package history, payment channel, paid amount, access dates, remaining supplier unlocks, pending activation state, and renewal actions for expired or cancelled access. Package checkout is a one-time payment: cards are not stored and packages do not auto-renew.
15. Admin subscription rows expose status-aware actions: pending requests can be approved or rejected, active access can be removed immediately, and cancelled or expired access can be reactivated. Removal preserves payment and subscription history instead of physically deleting financial audit records.
16. When an admin removes active access, the subscriber is notified by email and buyer subscription history presents the package as `INACTIVE`, making it clear that package privileges are no longer available.
17. Seller packages expose independent, short feature switches for product posting, product visibility, company-profile visibility, viewing other company profiles, receiving inquiries, lead inbox access, buyer messaging, demand responses, featured products, and priority support. Only selected features are granted by an active matching package.
18. Company creation, registration-document upload, verification workflows, and browsing marketplace products remain free seller capabilities.
19. If paid access becomes inactive, existing leads and conversations are retained but private content is not sent to the seller browser. The inbox shows protected placeholders and a package CTA.
20. Existing approved products remain stored but are removed from public results while visibility is inactive. Posting controls and direct posting routes require an active package with product posting.
21. Administrators can reassign a subscription to another active package with the same buyer/seller audience and Local/International track. The subscription status, payment reference, and access dates remain unchanged; the allowance resets to the replacement package limit and its entitlements apply immediately.
14. Package catalogs are audience-specific and server-resolved. Buyer-only
accounts see buyer sourcing packages everywhere; seller-only accounts see
seller membership packages for the selected market. Multi-role accounts follow
the explicit active workspace context. Seller cards always enter company
selection, while buyer cards remain account-scoped.
15. The buyer dashboard labels its package area **Buyer Sourcing & Supplier
Access**. It may only render records whose authoritative package audience is
`BUYER`; supplier contact unlocks are a buyer entitlement and must not be
presented as seller membership.
16. Buyer package enforcement covers the combined 30-day demand/RFQ allowance,
supplier contact-detail unlock allowance and mode, and supplier messaging.
Public marketplace listing pages remain browseable; protected contact details
remain masked until granted. Buyer-initiated listing inquiries and thread
replies require `buyerCanMessageSuppliers` on an active package for that market.
## Buyer package controls

The admin package form uses plain buyer-facing labels:

- Post buying requests
- Message suppliers
- View supplier profiles
- Unlock supplier contacts
- Unlock contacts yourself
- Save products
- Buying request limit
- Supplier contact limit
- Saved product limit

Receiving supplier responses is included with buying requests and messaging;
it is not sold as a standalone switch. `AI Supplier Matching` is a disabled
coming-soon control and is not advertised as active package functionality.

Buyer dashboard, mobile navigation, supplier directory, Messages Hub and
product Save actions read these live entitlements. A locked action routes to
the buyer package catalog with a clear explanation. Existing conversations,
buying requests, saved products and grants remain stored when access expires;
private responses, messages, saved items and contact details are withheld until
the matching feature becomes active again.

The supplier directory contains every verified company in its marketplace in
one list, whether the company was created by an administrator or through
supplier onboarding. Pending, draft, and rejected companies remain private.
Company origin and seller subscription status do not create separate public
lists or duplicate entries; buyer and seller entitlements still determine how
much profile and contact information each viewer may see.

Seller packages may independently include **View company profiles** and
**Access supplier contacts**. The latter reveals verified supplier phone and
email details to active members of the subscribed seller company for the
package term. A seller browsing the supplier directory is directed to seller
packages for these capabilities rather than being forced into a buyer package.
Buyer contact grants and quotas remain a separate sourcing workflow.

### Contextual package recommendations and buyer upgrades

Locked supplier-profile, contact-unlock, and supplier-messaging actions route
the buyer to the matching marketplace package catalog with the missing feature
identified. The catalog highlights the lowest-priced package that supplies the
feature. If the buyer already has an active package, a recommendation is shown
only when the replacement preserves every enabled buyer feature and allowance
and improves at least one capability.

Buyer upgrades are new one-time purchases rather than prorated amendments. The
current package remains active until Stripe payment is confirmed. Activation
then expires the previous package for that marketplace and starts the upgraded
package for its full configured term. Existing supplier grants remain stored
and count against the upgraded package's allowance. Same-package purchases,
downgrades, and replacements that remove access are rejected server-side.

Seller upgrades use the same safe replacement rule. The dashboard enables only
strictly higher-priced packages that preserve every existing seller feature
and allowance and improve at least one capability. Stripe confirmation or
admin approval expires the previous package and activates the upgraded package
for its full term. Current, lower, capability-reducing, and competing pending
package selections remain disabled with a specific reason.
