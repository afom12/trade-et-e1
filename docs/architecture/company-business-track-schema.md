# Company Business Track Schema Notes

To support track-specific seller dashboards and `/mydashboard` routing, the `Company` model now stores the onboarding business track.

## Schema Changes

## `Company` table

- `businessTrack` (`BusinessTrack`, required)

## New Enum

- `BusinessTrack`
  - `local_ecommerce`
  - `international_b2b`
  - `global`

## Migration

- `prisma/migrations/20260302231000_add_company_business_track/migration.sql`

## Data Impact

- Existing company rows are backfilled with `businessTrack = local_ecommerce` before the column is set to `NOT NULL`.
- New onboarding inserts must provide a valid `businessTrack` value.
- `Company.onboardingMarkets` additively stores the canonical seller market selections used to compose the dynamic form. Existing companies receive an empty array; no track or company record is rewritten.
