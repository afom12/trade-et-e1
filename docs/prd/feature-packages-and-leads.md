# Feature PRD: Service Package Gating & Smart Lead Generation

## Overview
TradeEthiopia introduces a dual-layer monetization and lead acquisition engine:
1. **Service Package Gating (Sellers Only)**: Packages (`ServicePackage`) are exclusively for sellers and exporters who wish to post, list, and promote products on TradeEthiopia marketplaces. To post a product, the user must be a registered seller with an active seller package.
2. **Free Buyer Access**: Sourcing on TradeEthiopia is 100% free and unmetered for buyers. Buyers are never asked to purchase packages, unlock quotas, or pay subscription fees for posting buying requests (RFQs), viewing verified supplier profiles, revealing supplier contact details, messaging suppliers, or saving products.
3. **Smart Lead Capture**: An authenticated modal and API workflow that captures registered buyers' item requests, phone numbers, and desired quantities for immediate supplier and sales-team follow-up.

## Key Features
- **Registered Lead Submissions**: Visitors must create an account or sign in before submitting. Account identity supplies the authoritative name and email; the form captures Ethiopian Phone (+251/09/07), Item Wanted, Quantity/Amount, and Notes.
- **Account Dropdown Promotion**: Signed-in sellers see their package status in the account icon dropdown. Buyers see their free sourcing workspace; sellers with expired packages see upgrade/renewal actions.
- **Service Package Tiers**: Active seller tiers, prices, durations, listing limits, and benefits are managed in `/dashboard/service-packages` and rendered from live `ServicePackage` records.
- **Admin Lead Management Portal**: `/dashboard/leads` to track, filter by status (`NEW`, `CONTACTED`, `IN_PROGRESS`, `CONVERTED`, `CLOSED`), and call lead phone numbers.

## User Experience Flow
1. Visitors may browse products and services. Starting an inquiry requires sign-up or sign-in, after which they return to the originating page.
2. Admin package definitions and payment/subscription records provide separate Local B2B and International B2B filters. Stripe-validated purchases remain automatically active, while only offline `PENDING` requests require manual payment confirmation.
3. Public seller package payment requires authentication and an active owner/admin company membership matching the package track. Users without a company are routed through the corresponding onboarding flow and returned to `/packages`; users managing several eligible companies must choose which company owns the subscription.
4. Every online package-payment button uses hosted Stripe Checkout. A customer with an active, unexpired package for that service is shown the active coverage instead of another payment action; payment becomes available again after expiration.
5. The buyer dashboard provides a free sourcing workspace with unlimited contact unlocks, active RFQs, and saved products. Historical payment records are retained purely for accounting audits and do not prompt buyers for package renewals.
6. Admin subscription rows expose status-aware actions: pending requests can be approved or rejected, active access can be removed immediately, and cancelled or expired access can be reactivated. Removal preserves payment and subscription history instead of physically deleting financial audit records.
7. Seller packages expose independent feature switches for product posting, product visibility, company-profile visibility, viewing other company profiles, receiving inquiries, lead inbox access, buyer messaging, demand responses, featured products, and priority support. Only selected features are granted by an active matching package.
8. Company creation, registration-document upload, verification workflows, and browsing marketplace products remain free seller capabilities.
9. If paid seller access becomes inactive, existing leads and conversations are retained but private content is not sent to the seller browser. The inbox shows protected placeholders and a package CTA.
10. Existing approved products remain stored but are removed from public results while visibility is inactive. Posting controls and direct posting routes require an active package with product posting.
11. Package catalogs and purchasing are seller-exclusive. Commercial membership packages apply strictly to seller companies for product listings, marketing visibility, lead generation, and demand response.
12. Sourcing is 100% free for buyers. Any signed-in buyer can view supplier profiles, unlock verified supplier phone numbers and emails without quota or payment, send inquiries, post RFQs, and save products.
13. The only time a package purchase is required is when a user wants to post a product, because posting products requires registering a seller company and activating a seller package.

## Free Buyer Sourcing Policy
- **Supplier Contact Unlocks**: Unlimited and free for signed-in buyers. No quotas, paywalls, or contact meters exist for buyers.
- **Supplier Profiles & Messaging**: Buyers can view verified supplier profiles and message suppliers directly at no charge.
- **Buying Requests (RFQs) & Saved Products**: Buyers can post requests and save products without package restrictions.
- **No Buyer Paywalls**: Buyers are never redirected to package checkout or shown upgrade modals during sourcing activities.

## Seller Packages & Upgrades
- Commercial packages (`b2b-package-1..5`, `local-b2b-package-1..3`) are scoped to seller companies (`audience = "SELLER"`).
- Product posting requires an active seller subscription. Non-sellers attempting to post products are guided to create a company profile and choose an appropriate seller tier.
- Seller packages may independently include **View company profiles** and **Access supplier contacts**. The latter reveals verified supplier phone and email details to active members of the subscribed seller company for the package term.
- Seller upgrades use the safe replacement rule: only strictly higher-priced packages that preserve every existing seller feature and improve at least one capability can be chosen.
- Online seller checkout supports independent Stripe and Chapa options. Chapa uses server-owned package pricing, persists an ETB payment intent before redirect, and activates access only after a matching signed-webhook or authenticated return reconciliation.
