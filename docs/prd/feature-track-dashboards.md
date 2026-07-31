# Feature: Track-Based Dashboards

## Summary

The `(userDashboard)` route group provides two independent dashboard experiences:

- `/mydashboard/local` for Local Marketplace sellers
- `/mydashboard/international-b2b` for International B2B sellers
- `/mydashboard/buyer` for Individual Buyers (with two-row navbar header matching ecosystem design with brand logo, search bar, language/hotline controls, user profile, category selector button, and green-icon ecosystem links)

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
- Sidebar brand titles (`LocalDash`, `B2BDash`) link back to `/`.
- **International B2B dashboard overview** features:
  - Welcome hero banner with company avatar, verification badge, ambient gradient blobs
  - Animated stat cards (Active Listings, New Leads with pulse indicator, My Requests, Package/Subscription)
  - Quick actions grid with "Post New Product" as primary CTA, links to Manage Listings, Leads Inbox, Packages, Company Profile
  - Recent inquiries feed showing latest 5 leads with status badges and timestamps
  - Leads Inbox uses compact, collapsible request cards. Expanded cards expose request details,
    conversation history, status management, direct phone/email actions, listing navigation,
    and an ownership-protected delete action with confirmation.
  - Lead replies open in a focused conversation drawer on desktop and a full-width sheet on
    mobile. The active thread refreshes every five seconds, supports optimistic sending, and
    keeps the buyer's request context visible while the supplier responds.
  - Supplier dashboards share a sticky responsive top bar with the active company name,
    account menu, and live unread-message/new-request indicators linked to Leads Inbox.
  - Subscription status card showing current tier, requests remaining, and upgrade CTA
  - "Post Product" link added to sidebar navigation under "Trade (B2B)" section
- Sidebar bottom includes a profile menu with:
  - user name/email display
  - change password action
  - dark/light mode toggle
  - sign out
- Seller dashboard shells use viewport-fixed height with independent content scrolling so sidebar profile controls remain visible while content grows.
- Buyer Saved Products uses compact horizontal cards with fixed thumbnails and
  responsive one-, two-, and three-column layouts to minimize dashboard height
  while preserving marketplace, price, remove, and quote actions.
- Buyer request conversations use the same focused communication pattern as the
  supplier inbox: a right-side drawer on desktop and a full-width sheet on
  mobile, with request context, unread badges, optimistic replies, and active
  five-second message refresh.

## Route Behavior

- `/mydashboard` now resolves the signed-in user's active company memberships:
  - If no company exists, user sees a guided empty-state on `/mydashboard` with instructions to go to home and use `Become a Seller` in the header.
  - If one routable company exists, user is redirected directly to its track dashboard:
    - Local track: `/mydashboard/local`
    - International B2B track: `/mydashboard/international-b2b`
  - `/mydashboard` is the server-side post-authentication workspace resolver.
  - If the account has exactly one authorized workspace, the resolver redirects
    directly to that buyer or company dashboard.
  - Dashboard types are presented explicitly as **Buyer Dashboard**, **Seller
    Dashboard** (one per active routable company), and **Admin Dashboard**.
  - Buyer access, every routable seller company, and existing Better Auth admin
    access count as separate workspaces. If an account can access more than one,
    `/mydashboard` renders a workspace picker containing every authorized type.
  - Admin availability reuses the same server-side admin guard as `/dashboard`;
    it is never inferred from a client-provided role.
  - Company IDs and role access are resolved on the server; the client does not
    choose or assert authorization.
  - If only non-routable tracks are present, user sees a dashboard availability message with a return-to-home action.
- `/mydashboard/local` is protected and requires at least one active company membership with `businessTrack = local_ecommerce`.
- `/mydashboard/international-b2b` is protected and requires at least one active company membership with `businessTrack = international_b2b`.
- Buyer, Local Seller, International B2B Seller, and Admin navigation provide a
  direct International B2B Marketplace link to `/marketplace/b2b`. The buyer
  and seller mobile drawers expose the same destination.

## Implementation Note

- Dashboard pages are intentionally independent and do not share a common dashboard-shell component, so each track can evolve without coupling.
