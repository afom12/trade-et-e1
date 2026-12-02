# Verified company shows "Company Profile Not Found"

## Symptom

A company appears in the verified supplier lists, but its public profile
(`/company/{id}`) shows "Company Profile Not Found" (or, since 2026-11-16,
"We couldn't load this profile").

## Incident 2026-11-16 (development database)

- Company: Tradethiopia Business Group — `VERIFIED`, verification `APPROVED`,
  not locked, 36 approved B2B listings. The data was fine.
- `GET /api/company/{id}` returned `500`: Postgres error `42703`
  `column service_packages.isListed does not exist` (Prisma `P2022`).
- Cause: the database was two migrations behind the code
  (`20261021120000_add_marketplace_package_tracks`,
  `20261021130000_add_service_package_is_listed`). The profile route loaded the
  company's active subscription with the whole `ServicePackage` row, which
  includes the missing column. Every company with an active service package
  failed; the page showed any failure as "not found".
- Fix: applied both migrations to the development database with
  `npm run db:migrate:dev-branch` (both additive: three enum values and one
  column defaulting to `true`; no rows changed).

## Code changes made so it cannot recur silently

- `app/api/company/[id]/route.ts` selects only the package fields it reads
  (`audience`, `isActive`, `companyProfileVisibility`) instead of the full row.
- `app/(main)/company/[id]/page.tsx` shows "Company Profile Not Found" only for
  a real `404`; a server or network error shows "We couldn't load this profile"
  with **Try again**.

Other routes still load full package rows (`include: { package: true }`, about
17 places: company access, buyer access, package checkout, proformas,
subscriptions). They fail the same way on a database that is behind, so the
real fix is always to apply the migrations.

## Production check (not done automatically)

Production was not queried. Before or after deploying, confirm it has every
migration in `prisma/migrations`:

1. With the production direct URL, run `npx prisma migrate status`
   (read-only). It lists migrations not yet applied.
2. If `20261021120000_add_marketplace_package_tracks` or
   `20261021130000_add_service_package_is_listed` (or any other) is listed,
   inspect its SQL (both above are additive) and apply it with
   `npx prisma migrate deploy` using `DIRECT_URL`, following the project's
   production migration process.

## Diagnosing the next time

1. Open the browser network tab on the profile: `404` means the company is
   missing, locked (`code: "SELLER_LOCKED"`) or not published; `500` means a
   server error. Check the server log for `Error loading company profile:`.
2. `P2022` / `42703 column ... does not exist` means a migration is missing on
   that database: compare `prisma/migrations` with `_prisma_migrations`.
3. A company is published when its `status` is `VERIFIED` or it has an active
   seller package with `companyProfileVisibility`.
