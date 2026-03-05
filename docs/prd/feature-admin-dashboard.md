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

## Design Direction

- Clean, light-first enterprise dashboard inspired by the provided visual reference
- Dark mode compatibility using existing theme classes and `ModeToggle`
- Responsive behavior:
  - Sidebar and content stack on small screens
  - Table area supports horizontal scroll on narrow viewports
  - Dashboard shell uses a viewport-fixed height with independent content scrolling so sidebar profile controls remain visible

## Notes

- This admin dashboard is separate from seller dashboards under `/mydashboard/*`.
- The sidebar is intentionally defined at the route layout level so future admin pages under `/dashboard/*` share the same shell.
- Access control is enforced at `app/(dashboard)/dashboard/layout.tsx` and all `/api/admin/*` endpoints:
  - unauthenticated users are redirected to `/sign-in` (or return `401 Unauthorized`)
  - non-admin users are redirected to `/` (or return `403 Forbidden`)
  - admin access is granted by `session.user.role === "admin"` or by inclusion in `BETTER_AUTH_ADMIN_USER_IDS`
- Sidebar now includes a `Users` menu item linked to `/dashboard/users`.
- Sidebar `Users` section now includes a submenu item `Roles` linked to `/dashboard/users/roles`.
- Sidebar now has a bottom profile menu showing user name/email with:
  - `Change Password` (sends reset link)
  - theme switch (`Dark Mode` / `Light Mode`)
  - `Sign Out`
- The sidebar profile menu is now a reusable component shared by admin and seller dashboards.
- Theme toggle was moved from the upper sidebar section into the profile menu.
- While impersonating, a floating `Stop Impersonation` button is shown at the top and ends impersonation when clicked.
