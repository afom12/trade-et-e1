# Feature: Unified Seller Dashboard

## Summary

The `(userDashboard)` route group provides three dashboard experiences:

- `/mydashboard/seller` — one seller workspace covering both Local B2B and International B2B. A company can hold packages for either or both tracks (see `lib/company-access.ts`), so there is no per-track dashboard shell anymore — every page renders both tracks' content via tabs (`WorkspaceTrackTabs`) and which tab is unlocked is decided by which package(s) the active company actually holds, not by which URL you're on.
- `/mydashboard/buyer` for Individual Buyers — a modern, zero-subscription sourcing and procurement hub featuring:
  - Compact Hero workspace banner with verified buyer badge, quick search and RFQ dispatch triggers.
  - High-signal single-row procurement metrics (Sourcing Inquiries, Pending Quotes, Active Negotiations, Saved Wishlist).
  - Streamlined 4-tab workspace layout:
    1. **Sourcing Inquiries (RFQs)**: Searchable, status-filtered inquiry manager with live supplier chat drawer (`LeadThread`) and quick quote request action.
    2. **Saved Wishlist**: Visual grid of bookmarked products across B2B and local marketplaces with one-click quote requests and zero paywalls.
    3. **Verified Exporters**: Directory search to browse and contact vetted Ethiopian suppliers and manufacturers directly with 100% free access.
    4. **Trade Toolkit**: Foreign exchange estimator (USD ⇄ ETB), container/bag volume converter, export compliance guide, and shipping Incoterms cheat sheet.
  - 100% Free Buyer Access: All buyer-side capabilities (posting demands, RFQs, saving products, messaging, and unlocking supplier contacts) are completely free with zero packages or subscription locks.
- `/mydashboard` for Admin access to `/dashboard`.

The old `/mydashboard/local` and `/mydashboard/international-b2b` prefixes still exist as thin redirect routes (every sub-path forwards to the matching `/mydashboard/seller/...` path, preserving query params) so that already-stored notification links, bookmarks, and old onboarding callback URLs keep working. No new code should link to the old prefixes — link to `/mydashboard/seller/...` directly.

## Why one dashboard instead of two

Two independent per-track dashboards made sense when a company could only ever operate on the track it registered under. Once a company could hold packages for both Local and International B2B simultaneously, the two dashboard shells became duplicate scaffolding around what was functionally one workspace — the same sidebar items, the same panels, just wired to two different URLs and re-fetching the same "which company is active" data independently on every navigation. Consolidating:
- removes the "why do I have to pick a dashboard" ambiguity for sellers who operate on one track — there's nothing to pick, there's one dashboard, and only the tabs relevant to a purchased package do anything;
- cuts DB round-trips per navigation, since `lib/resolve-active-company.ts`'s `resolveActiveCompanyId`/`tryResolveCompanyId`/`getActiveCompanies` are wrapped in React's `cache()` and shared between the layout and the page instead of each independently re-querying `companyMember`.

## Design Direction

- Sidebar-first analytics layout inspired by modern ecommerce admin dashboards.
- Top header (`SupplierDashboardTopbar`) with Home shortcut, unread-messages badge, notification bell, and profile avatar — shared across every dashboard page via the layout.
- Sleek native mobile app overview layout:
  - Unified business header displaying company display name, clean status indicators (`Verified Business`, `In Review`), and active marketplace tracks.
  - Mobile-app native status alert (`VerificationReminderBanner`) with compact padding, soft background, and direct documents CTA while retaining required verification status copy.
  - Focused 3-card operational KPI row (Active Listings, New Inquiries, My Requests) replacing cramped 4-card grids.
  - Dedicated "Seller Membership & Plan" showcase card (`data-tour="seller-packages"`) displaying tier status, listing allowances, direct buyer inquiry benefits, and Upgrade/Manage actions.
- Sidebar nav: Overview, Post Product, My Listings, Leads Inbox, My Requests, Packages, Company Profile, Verification Documents, Verification Status — one set, not duplicated per track.
- Every page whose content is genuinely track-specific (Overview, Post Product, Listings, Leads Inbox, Packages) renders both tracks via `WorkspaceTrackTabs`, gated per-tab by `getCompanyAccessLevel(companyId, track)` — a tab a company hasn't purchased shows `SubscriptionFeatureGate` instead of the feature.
- Pages that were never actually track-specific (My Requests, Company Profile, Verification Documents, Verification Status) are single views — no tabs, since a tabbed UI over identical content would just be ambiguous.
- Sidebar bottom includes a profile menu with: user name/email display, change password action, dark/light mode toggle, sign out. No cross-links to the Buyer dashboard or a "Back to Home" button in the sidebar — the navbar's own Home button already covers that, and Buyer/Seller are treated as fully separate workspaces with no navigation crossover between them.
- Seller dashboard shell uses viewport-fixed height with independent content scrolling so sidebar profile controls remain visible while content grows.

## Route Behavior

- `/mydashboard` resolves the signed-in user's active company memberships:
  - If no company exists, the user sees a guided empty-state with instructions to go to home and use "Become a Seller" in the header.
  - If exactly one authorized workspace exists total (buyer, one company, or admin), the resolver redirects there directly.
  - Every routable company (any active membership, any business track) routes to `/mydashboard/seller?companyId=<id>` — multiple companies still produce multiple destinations, so the chooser still appears when someone has 2+ companies.
  - Buyer access, every routable company, and Better Auth admin access each count as a separate workspace for the "is there more than one?" check.
  - Company IDs and role access are resolved on the server; the client does not choose or assert authorization.
- `/mydashboard/seller` is protected and requires at least one active company membership (any business track — a company's own `businessTrack` no longer gates which dashboard section it can reach).
- `/mydashboard/local/*` and `/mydashboard/international-b2b/*` are redirect-only routes forwarding to `/mydashboard/seller/*`.
