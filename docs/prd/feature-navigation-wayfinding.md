# System Wayfinding & Navigation Specification

## Overview
This document specifies the navigation structure, breadcrumb wayfinding, search routing, and sister platform integration across TradeEthiopia.

## Key Navigation Workflows

### 1. Sister Platform Links
The top secondary navbar and mobile menu link directly to TradeEthiopia's sister platforms:
- **Enisra Jobs**: Opens `https://enisra.com` in a new tab with `target="_blank"` and `rel="noopener noreferrer"`.
- **Tesbinn Training**: Opens `https://tesbinn.com` in a new tab with `target="_blank"` and `rel="noopener noreferrer"`.
- **TradEx TV Media**: Opens `https://tradextv.com` in a new tab with `target="_blank"` and `rel="noopener noreferrer"`.

### 2. Functional Search Bar
- Submitting search queries from header inputs redirects directly to `/marketplace/local?q=<query>` or `/global?q=<query>` depending on context.

### 3. Wayfinding & Breadcrumbs
- Shared `Breadcrumbs` component (`components/breadcrumbs.tsx`) provides location awareness and single-click return navigation across product detail pages, company verification reviews, and user/admin dashboards.

### 4. Dashboard & Ecosystem Interactivity
- Admin sidebar items (`Products`, `Flash Sales`, `Customers`, `Order List`, `Report`, `Settings`) map to active query tabs (`/dashboard?tab=...`).
- User vendor dashboard items for Local and International B2B map directly to active views and tabs.
- Internal ecosystem routes (`/marketplace/africa`, `/b2b`, `/import-export`, `/expo`, `/shebalandtour`, `/bunatale`) render interactive ecosystem feature modules instead of 404 dead ends.
