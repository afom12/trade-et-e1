# Feature PRD: Service Package Gating & Smart Lead Generation

## Overview
TradeEthiopia introduces a dual-layer monetization and lead acquisition engine:
1. **Service Package Gating**: Users must subscribe to a `ServicePackage` (Starter, Silver B2B, Gold Global) before requesting main platform services (e.g. RFQ, Supplier Contact, Escrow Protection).
2. **Smart Lead Capture**: A modal and API system to capture visitor item requests, names, phone numbers, and desired quantities for immediate sales team follow-up.

## Key Features
- **Public & Authenticated Lead Submissions**: Captures Name, Ethiopian Phone (+251/09/07), Item Wanted, Quantity/Amount, and Notes.
- **Account Dropdown Promotion**: Signed-in users see their package status in the account icon dropdown. Free users are invited to buy a package; subscribed users see their current package and an upgrade/manage CTA.
- **Service Package Tiers**:
  - `Starter Lead Package`: Free tier with basic requests.
  - `Silver B2B Trader Package`: 2,500 ETB / month with 25 priority RFQs & escrow guarantee.
  - `Gold Global Enterprise Package`: 7,500 ETB / 90 days with unlimited requests & VIP sourcing desk.
- **Admin Lead Management Portal**: `/dashboard/leads` to track, filter by status (`NEW`, `CONTACTED`, `IN_PROGRESS`, `CONVERTED`, `CLOSED`), and call lead phone numbers.

## User Experience Flow
1. Visitor browses products/services or clicks "Service Packages".
2. Buyer dashboard users can pay for buyer sourcing packages by card through Stripe, or request sales-assisted approval.
3. Company owners/admins can pay for seller packages by card from the company dashboard, or request sales-assisted approval.
4. Successful Stripe payment activates the package automatically through the webhook.
5. Sales-assisted requests create pending subscriptions for `/dashboard/packages` admin approval.
6. Sourcing desk receives lead records in `/dashboard/leads` and contacts customers by phone/WhatsApp when a lead callback is submitted.
