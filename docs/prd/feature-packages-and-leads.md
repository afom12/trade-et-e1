# Feature PRD: Service Package Gating & Smart Lead Generation

## Overview
TradeEthiopia introduces a dual-layer monetization and lead acquisition engine:
1. **Service Package Gating**: Users must subscribe to a `ServicePackage` (Starter, Silver B2B, Gold Global) before requesting main platform services (e.g. RFQ, Supplier Contact, Escrow Protection).
2. **Smart Lead Capture**: A modal and API system to capture visitor item requests, names, phone numbers, and desired quantities for immediate sales team follow-up.

## Key Features
- **Public & Authenticated Lead Submissions**: Captures Name, Ethiopian Phone (+251/09/07), Item Wanted, Quantity/Amount, and Notes.
- **Service Package Tiers**:
  - `Starter Lead Package`: Free tier with basic requests.
  - `Silver B2B Trader Package`: 2,500 ETB / month with 25 priority RFQs & escrow guarantee.
  - `Gold Global Enterprise Package`: 7,500 ETB / 90 days with unlimited requests & VIP sourcing desk.
- **Admin Lead Management Portal**: `/dashboard/leads` to track, filter by status (`NEW`, `CONTACTED`, `IN_PROGRESS`, `CONVERTED`, `CLOSED`), and call lead phone numbers.

## User Experience Flow
1. Visitor browses products/services or clicks "Service Packages".
2. Visitor fills out the **Smart Lead Capture Modal** or selects a **Service Package**.
3. Sourcing desk receives the lead record in `/dashboard/leads` and contacts the customer via phone/WhatsApp.
