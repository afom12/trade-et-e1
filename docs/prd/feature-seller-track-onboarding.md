# Feature: Seller Track Onboarding

## Summary

`Become a Seller` now supports track-specific onboarding entry points:

- Local Ecommerce
- International B2B
- Global

## Navigation Behavior

- In desktop mega menu, each track is clickable.
- Hovering a track updates contextual preview content in the mega panel.
- Clicking a track navigates to a dedicated onboarding page:
  - `/onboarding/local-ecommerce`
  - `/onboarding/international-b2b`
  - `/onboarding/global`

## Onboarding Experience

Each track page includes a multi-step company creation form grouped by company schema:

1. Company Identity
2. Location & Contact
3. Verification Preferences

## Output

On successful submit, a company profile is created and linked to the signed-in user as `OWNER`.
