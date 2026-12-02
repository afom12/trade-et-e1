# Feature: Main Admin Dashboard

## Summary

A new admin analytics dashboard is available at `/dashboard` via the `(dashboard)` route group.
Access is restricted to authenticated admin users.

## Route Structure

- `app/(dashboard)/dashboard/layout.tsx`
  - Provides the persistent dashboard shell with:
    - Left side navigation menu
    - Theme toggle area
  - Uses a full-width/full-height shell without outer padding
- `app/(dashboard)/dashboard/page.tsx` (redesigned 2026-11-16)
  - Server-rendered from live database figures (`lib/admin-dashboard-data.ts`);
    nothing is estimated, sampled or hard-coded.
  - **Filter row:** greeting, date, a 7 / 30 / 90-day range (`?range=`, default
    30) and Refresh. Changing the range or refreshing keeps the current figures
    on screen, dimmed, until the new ones arrive.
  - **Needs your attention:** one card per queue with waiting work, each opening
    the page where it is handled: Chapa payments needing review, products to
    moderate (B2B / Local / Africa), Package Manager requests, service-package
    subscription requests, company verifications in review or escalated, buyer
    demands to review, new leads, aviation submissions and listings, new tower
    investor enquiries. Empty queues are hidden; with none, "All caught up".
  - **Key figures:** new users, companies, listings and leads in the range, each
    with the change against the previous period of the same length, a daily
    sparkline and the all-time total.
  - **Platform activity chart:** daily new users, companies, listings and leads.
    Crosshair tooltip listing every shown series, keyboard reading (arrow keys),
    legend buttons that show/hide series, and a table view of the same data.
  - **Package revenue:** amount actually paid in the range per currency
    (Package Manager `paidAt`, voided payments excluded, currencies never mixed),
    active Package Manager packages per marketplace, active service-package
    subscriptions.
  - **Live listings by marketplace**, **Supplier profiles** (complete profile /
    verified but incomplete / not verified, from `lib/company-readiness.ts`),
    **Quick actions** and **Recent activity** (latest sign-ups, companies,
    listings, leads and package requests).
  - If the database cannot be reached, the page shows an error card with
    "Try again" instead of failing.
- `app/(dashboard)/dashboard/users/page.tsx`
  - Provides admin users management view backed by database data:
    - Top summary cards (totals and access coverage)
    - Search input for filtering
    - Sortable table columns (name, email, verification, roles, joined date)
    - Row `Actions` dropdown (`...`) with Edit, Manage Roles, Impersonate, Deactivate options
    - Manage Roles flow opens a modal that supports:
      - adding a new role to the user
      - listing the user's current roles
      - removing existing roles from the user
    - Impersonate action calls Better Auth admin impersonation flow
    - Shadcn toasts are shown for create-role, assign-role, impersonation start, and impersonation stop outcomes
    - Pagination (20 users per page)
- `app/(dashboard)/dashboard/users/roles/page.tsx`
  - Provides role management view backed by database data:
    - Top summary cards (role and assignment coverage)
    - Paginated role table (20 roles per page)
    - Create-role modal trigger (`+ Add Role`) for adding roles
- `app/(dashboard)/dashboard/company-verifications/page.tsx` (redesigned 2026-11-16)
  - **Pipeline cards** for In review, Escalated, Approved, Rejected, Not
    submitted and Locked, counted across all companies (they previously counted
    only the 20 rows on the current page). Clicking a card filters the list to it.
  - **Filters** (one row, all kept in the URL so views can be shared):
    search by name, legal name, email, city, registration number or TIN (as you
    type); several statuses at once; track; has / has no documents; locked /
    active; submitted-date range (Addis Ababa days; created date when never
    submitted); "Clear N filters".
  - **Sorting**: a sort menu (newest or oldest submissions, name A→Z / Z→A,
    newest companies, recently reviewed, most documents, highest risk score)
    plus clickable column headers. Names sort by the displayed name. Ties are
    broken consistently so paging never repeats or skips a company.
  - **Paging**: 20, 50 or 100 per page.
  - **Multi-select**: per-row checkboxes, select page, Shift+click ranges;
    the selection is kept across pages (up to 50).
  - **Bulk actions**: Move to review, Escalate, Approve, Reject, Lock, Unlock
    and Export CSV. Each shows which selected companies it applies to and what
    will happen (including who is emailed), and confirms before running.
    Reject and Lock need a reason the companies see; Lock also needs `LOCK`
    typed. Results are listed per company; failures stay selected. Same rules
    as single-company review (`POST /api/admin/companies/bulk`).
  - **No deleting**: companies are locked (reversible), never deleted.
  - Any database failure shows a "Try again" card instead of crashing.
- `app/(dashboard)/dashboard/company-verifications/[companyId]/page.tsx`
  - Provides deep review page for a single company:
    - Full company profile and contact/location fields
    - Verification metadata and reviewer context
    - Company members list
    - Uploaded documents list with direct file links and metadata (type, status, issue/expiry, uploader)
    - Per-document verification modal (document preview + manual check form for result/score/details)
    - Verification checks per document and decision timeline history
    - Document cards show latest check by default, with expandable older-check history
    - Passed documents are visually marked with a green check icon
    - Verify modal pre-populates values from latest passed check when document is already passed
    - Decision controls for changing verification status (In Review, Approved, Rejected, Escalated, Not Submitted)
    - Approval guard enforces that all uploaded documents must have latest check result `PASS` before company can be approved

- `app/(dashboard)/dashboard/suppliers/[companyId]/page.tsx`
  - Lets an authorized administrator complete every storefront field for an admin-created or supplier-created company without impersonating a supplier session.
  - Uses the exact same six-section storefront editor as the company workspace, including About & Identity, media, company facts, export/logistics, certifications/updates, and contact/address.
  - Links to the live public profile and existing package-management area.
  - Provides a **Post product** action that creates a listing under the selected company through the normal company listing workflow. Package capabilities and listing limits remain enforced, and the new listing enters moderation as pending.
  - Assigns an existing account or securely provisions a new supplier-owner account. New owners receive an expiring password-setup link; admins never generate, view, or distribute a usable password.

- **Product Management View (`/dashboard/products`)**:
  - Admins can edit any product's title, description, category, price, logistics, image, contact details, visibility/moderation fields, and public company assignment.
  - The **Posted by company** assignment controls the public owner label while the original creator remains preserved for audit history. Cross-marketplace company assignment is rejected server-side.
  - Structured into dedicated tabs: "All Marketplaces", "Global B2B Exports" (`/api/admin/products`), "Local B2B Wholesale" (`/api/admin/local-products?track=B2B_WHOLESALE`), and "Retail B2C" (`/api/admin/local-products?track=B2C_RETAIL`).
  - Full Admin moderation: Approve, Reject, Edit, Delete, Bulk Action, and MOQ/Unit editing for local wholesale items.
  - The "All" status explicitly requests every moderation state; it does not inherit the public approved-only API default.
  - Product status mutations accept the UI labels consistently for B2B and local products, while the server normalizes and validates them before writing PostgreSQL.
  - B2B products can be featured or unfeatured directly from the table, with optimistic feedback and rollback when the database update fails.
  - The first 40 records per selected product source load immediately. Additional records use cursor-based "Load 40 more" pagination instead of fetching the full catalog.
  - **Ordering (2026-11-12)**: rows are sorted after the three sources are merged, so "All Marketplaces" no longer lists every Global Export row before every local and Africa row. The default is **Needs review first**: Pending listings on top, then Approved, then Rejected, newest first within each group. The **Sort** menu also offers Newest first, Oldest first, Name (A–Z) and Price (high to low / low to high). The Product, Price, Posted and Status column headers sort too. Price sorting reads the first number in the free-text price; listings without a price or date go last. Logic: `lib/admin-product-sort.ts`, tests: `unit/admin-product-sort.test.ts`. Sorting covers the loaded rows; the footer says so while more can be loaded.
  - **Review queue**: while listings are pending and another status tab is open, an amber banner shows how many are waiting, with **Review now, oldest first** (Pending tab, oldest first). Pending rows have an amber edge and one-click **Approve** and **Reject** buttons; the same actions stay in the row menu.
  - **Posted column**: when each listing was posted ("3 h ago", "Yesterday", then the date; the full time on hover). Pending listings waiting 2 days or more also show "Waiting N days".
  - **Honest data**: missing supplier phone or email shows "No phone" / "No email" instead of TradeEthiopia's own contact details. Package stars come only from the listing's package tier (or Featured), never from the seller's name.
  - **Load 40 more** also works on the Africa tab.
  - Long product names are truncated within a fixed table layout. Lower-priority price and contact columns progressively hide on narrower screens while horizontal scrolling keeps moderation controls reachable.

- **Promotions (`/dashboard/promotions`)** (2026-11-16):
  - `/api/admin/promotions`, `/api/admin/promotions/[id]` and
    `/api/admin/promotions/upload` require a platform admin
    (`requireAdminApi`). Before, any signed-in account could create, edit,
    delete or upload promotion media.
  - The list no longer re-creates three sample promotions (third-party sample
    videos) whenever it is empty, so deleting every promotion keeps it empty.
    Existing promotion rows are not changed.
  - A new promotion starts with empty poster, video, features and specs
    instead of sample content.

## Design Direction

- Clean, light-first enterprise dashboard inspired by the provided visual reference
- A dashboard-scoped typography hierarchy keeps interface copy readable and restrained: `black` maps to 700 for primary metrics and page titles, `extrabold` to 650 for section headings, `bold` to 600 for emphasized labels/actions, and `semibold` to 550 for supporting controls. Normal body copy remains 400. This applies only inside the admin shell and does not alter public marketplace or seller-dashboard typography.
- Dark mode compatibility using existing theme classes and `ModeToggle`
- Responsive behavior:
  - Mobile screens (< md) render a sticky top header bar with a hamburger toggle button opening a slide-over mobile sidebar drawer.
  - Desktop screens (md+) render a fixed 64-wide sidebar column with independent navigation scrolling.
  - Sidebar layout uses internal vertical scrolling (`flex-1 overflow-y-auto min-h-0`) so menu items never push the bottom account profile menu (`DashboardProfileMenu`) off-screen.
  - Navigation items are structured into groups (2026-11-16): `Overview`
    (Dashboard), `Marketplace` (Products, Suppliers & Companies, Verifications,
    Buyer Demands, Leads), `Packages & payments` (Package Manager, Payments,
    Service Packages, Package Subscriptions, Supplier Access), `Content &
    programs` (Promotions & Ads, Aviation & Aircraft, Tower Investors), `People`
    (Users → Roles) and `AliExpress connection` (token status for the Global
    Market catalog). The menu is defined once as data in `admin-sidebar.tsx`.
  - Removed as non-functional (2026-11-16): the `Customers`, `Analytics` and
    `Settings` links (they pointed to `/dashboard?tab=…`, which no page
    handled), the sidebar "Need help? Contact Support" card, the duplicate
    sidebar theme toggle (the header toggle and profile menu remain), the
    header profile chevron that opened nothing, and the hard-coded fallback
    admin name. Service Packages no longer shows disabled "Coming soon"
    feature checkboxes.
  - Table area supports horizontal scroll on narrow viewports.

## Notes

- This admin dashboard is separate from seller dashboards under `/mydashboard/*`.
- The sidebar is intentionally defined at the route layout level so future admin pages under `/dashboard/*` share the same shell.
- Access control is enforced at `app/(dashboard)/dashboard/layout.tsx` and all `/api/admin/*` endpoints:
  - unauthenticated users are redirected to `/sign-in` (or return `401 Unauthorized`)
  - non-admin users are redirected to `/` (or return `403 Forbidden`)
  - admin access is granted by `session.user.role === "admin"` or by inclusion in `BETTER_AUTH_ADMIN_USER_IDS`
- The dedicated admin sign-in page validates access through
  `GET /api/admin/session` before entering the dashboard. This keeps environment
  allow-list authorization on the server and signs out a successfully
  authenticated account that does not have admin access.
- Sidebar now includes a `Users` menu item linked to `/dashboard/users`.
- Sidebar `Users` section now includes a submenu item `Roles` linked to `/dashboard/users/roles`.
- Sidebar includes `Company Verification` menu item linked to `/dashboard/company-verifications` (placed after `Users`).
- Sidebar now has a bottom profile menu showing user name/email with:
  - `Change Password` (sends reset link)
  - theme switch (`Dark Mode` / `Light Mode`)
  - `Sign Out`
- The sidebar profile menu is now a reusable component shared by admin and seller dashboards.
- Theme toggle was moved from the upper sidebar section into the profile menu.
- While impersonating, a floating `Stop Impersonation` button is shown at the top and ends impersonation when clicked.
