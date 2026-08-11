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
- `app/(dashboard)/dashboard/page.tsx`
  - Provides the default dashboard home content:
    - Header with report title and search action
    - KPI summary cards
    - Revenue chart panel
    - Sales-by-location panel
    - Monthly target panel
    - Top selling products table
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
- `app/(dashboard)/dashboard/company-verifications/page.tsx`
  - Provides company verification operations view:
    - Pipeline KPI cards (review, escalation, approval, coverage)
    - Queue health and business-track distribution widgets
    - Verification directory with sortable columns, right-aligned company-name search, clear action, and pagination (20 companies per page)
    - Search updates preserve viewport position (no forced scroll-to-top)
    - Default sort on `Submitted` as latest-to-oldest
    - Row action button `Review` to open full company review
    - Database connection failures render an in-page unavailable state with retry instead of crashing the route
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
  - Long product names are truncated within a fixed table layout. Lower-priority price and contact columns progressively hide on narrower screens while horizontal scrolling keeps moderation controls reachable.

## Design Direction

- Clean, light-first enterprise dashboard inspired by the provided visual reference
- Dark mode compatibility using existing theme classes and `ModeToggle`
- Responsive behavior:
  - Mobile screens (< md) render a sticky top header bar with a hamburger toggle button opening a slide-over mobile sidebar drawer.
  - Desktop screens (md+) render a fixed 64-wide sidebar column with independent navigation scrolling.
  - Sidebar layout uses internal vertical scrolling (`flex-1 overflow-y-auto min-h-0`) so menu items never push the bottom account profile menu (`DashboardProfileMenu`) off-screen.
  - Navigation items are structured into logical groups (`Overview`, `Management`, `Integrations & System`).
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
