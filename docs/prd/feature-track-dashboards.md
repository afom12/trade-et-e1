# Feature: Track-Based Dashboards

## Summary

The `(userDashboard)` route group now provides two independent dashboard experiences:

- `/myDashboard/local` for Local Marketplace sellers
- `/myDashboard/international-b2b` for International B2B sellers

The Global (China) dashboard route has been removed from this module.

## Design Direction

- Sidebar-first analytics layout inspired by modern ecommerce admin dashboards
- Top header with search, alerts, and profile avatar
- Core modules:
  - KPI summary cards
  - Sales revenue chart area
  - Customer statistics panel
  - Distribution map panel
  - Top products table

## Route Behavior

- `/myDashboard` redirects to `/myDashboard/local`.

## Implementation Note

- Dashboard pages are intentionally independent and do not share a common dashboard-shell component, so each track can evolve without coupling.
