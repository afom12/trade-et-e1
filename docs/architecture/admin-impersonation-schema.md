# Admin Impersonation Schema Notes

To support Better Auth Admin plugin impersonation, auth tables include additional columns:

## `user` table

- `role` (`TEXT`, required, default `"user"`)
- `banned` (`BOOLEAN`, required, default `false`)
- `banReason` (`TEXT`, nullable)
- `banExpires` (`TIMESTAMP(3)`, nullable)

## `session` table

- `impersonatedBy` (`TEXT`, nullable)

## Migration

- `prisma/migrations/20260302190000_add_admin_impersonation_fields/migration.sql`

## Data Impact

- Existing users are backfilled to `role = "user"` where null.
- Existing sessions remain valid; impersonation metadata is optional (`impersonatedBy` nullable).
