-- Seed the ADMIN RBAC role so that assigning it via the User Management
-- "Manage Roles" UI actually syncs to real admin access (the assign/remove
-- role API routes only flip the flat user.role column when a Role with
-- code = 'ADMIN' is assigned/removed). Without this row, promoting a user
-- to admin through the RBAC UI silently no-ops.
INSERT INTO "Role" ("id", "code", "name")
VALUES ('admin-role-seed', 'ADMIN', 'Admin')
ON CONFLICT ("code") DO NOTHING;
