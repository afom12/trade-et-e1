# New pkgcontroller verification

The backend uses the existing Node/tsx unit runner and Playwright API tests; no dependencies were added.

## Automated coverage

All Access browser regressions in `tests/seller-workspace-components.spec.ts` mount the real seller dialog and Packages panel with mocked APIs. They verify custom bundle detection, live terms and pricing, selection through review and checkout handoff, no offers for archived-only catalogs, country eligibility, and opening the payment chooser. Run with `npx playwright test --config=playwright.image-upload.config.ts tests/seller-workspace-components.spec.ts --grep 'All Access'`. These tests do not charge payments or write database records.

`unit/new-pkgcontroller.test.ts` verifies all image prices, supported services, product allowances, input validation, multi-market coverage, overlapping bundle rejection, month-end expiry, pending/cancelled/expired access, and safe partial edits to archived offers.

`tests/new-pkgcontroller.spec.ts` exercises actual authenticated API calls against an isolated database: role authorization, company membership, idempotent seeding, multi-market requests, concurrent retries, pending-access denial, catalog snapshots, payment mismatch rejection, approval, duplicate approval rejection, marketplace isolation, service authorization, revenue, archiving without revocation, cancellation and audit preservation. Fixture records use unique identifiers and are retained; no destructive cleanup runs.

The same flow now opens the real admin Package Manager using an authenticated browser session. It verifies the sidebar destination, creates/edits/archives/restores a package through the UI, approves a pending request with payment confirmation, and filters the sales ledger by package. This exercises the UI against the actual new-controller routes, without mocked sales or subscriptions.

## Commands and recorded results

- 
px prisma generate`: passed.
- 
px tsc --noEmit`: passed.
- 
pm run lint`: passed with existing repository warnings; targeted lint on new code is clean.
- 
pm run test:unit`: 161 passed, zero failures.
- 
pm run db:migrations:check`: passed.
- E2E preflight 
ode scripts/validate-test-database.mjs`: blocked because `.env.test` is missing. The database-backed API test has not run.

To execute the API test, configure `.env.test` with matching runtime/direct URLs targeting a dedicated test database, inspect and apply the additive migrations there, validate it with the preflight above, then run 
px playwright test tests/new-pkgcontroller.spec.ts --project=chromium`. Do not bypass the database guard or use development/production data for fixtures.

The old product and RFQ mutation handlers still use their existing package system. This suite verifies the new controller's authorization decisions; it does not assert integration of those legacy handlers or enforcement of shared listing usage in them.

Six-package catalog regression: unit tests verify fixed order, grouped billing terms, missing offers, archived offers, preserved prices, and exclusion of custom offers. The Package Manager E2E verifies six cards, absence of Add package, read-only identity, and billing-option edit/archive/restore within a card.


Pricing-image tests cover all six feature lists, inherited bundle services, removal of unrelated free services from paid local plans, normalization of stale catalog data, and preservation of custom offers. The admin E2E checks eight fixed Local B2B inclusions without generic Post Products or Basic Support options.


The admin E2E now verifies Create package, custom offer visibility, edits, Delete confirmation, exclusion of deleted offers from the public catalog, and Restore. It also verifies the six standard cards remain grouped separately.


Marketplace validation coverage checks empty create/update rejection, single/multiple selection, inline editor feedback, saved marketplace display, and inclusion/exclusion in the selected/unselected public marketplaces.


The admin E2E locates newly created packages in the main catalog and verifies that the Additional packages heading is absent.


Custom-package deletion E2E expects the card to disappear, checks that catalog=custom returns active offers only, and verifies the archived database record remains present.


Marketplace grouping tests verify single and multiple destinations, exclusion from unrelated markets and bundle cards, archived-offer visibility for restoration, and changed assignments. The admin creation E2E locates the custom offer inside Local B2B and checks its absence from Africa B2B.
# Static Marketplace Coverage

- Assert the Package Manager renders exactly six cards: the five marketplace cards plus All Access.
- Assert the All Access card contains its monthly, six-month, and annual standard offers.
- Assert marketplace create, update, and delete APIs return `405`.
- Assert unknown marketplace identifiers fail validation.
- Create, edit, archive, reveal with **Show archived**, and restore a Global Market package using the same package workflow as other marketplaces.
- Assert an active Global Market package appears in the seller package selector and checkout cart.
- Assert Free and All Access definitions include `GLOBAL_MARKET` after the additive migration.
- Assert legacy packages using `global` are normalized to `GLOBAL_MARKET` and appear in the Global Market card.
- Assert a Global Market package created in the admin UI appears by name and package count in the seller **Choose a Plan** dialog.
- Assert each seller package exposes its listing allowance, marketplace coverage, complete service count, and readable included-service labels.

## Payment channels and Stripe checkout (2026-10-08)

`unit/package-payment-channel.test.ts` covers the FREE/LOCAL/STRIPE rule (including Prisma Decimal
prices), Stripe minor-unit conversion, and strict checkout input.

Manual UAT (Stripe test keys plus `stripe listen --forward-to localhost:3000/api/webhook`):

1. As a company owner open `/mydashboard/seller/packages`; packages come from Package Manager.
2. Local B2B (ETB) > "Pay locally / request approval" > admin Package Manager shows Pending / Local payment >
   approve with reference > seller page shows it active.
3. International B2B (USD) > "Pay with card" > pay with `4242 4242 4242 4242` > redirected back; banner
   reaches "Your package is active"; admin shows Active / Card (Stripe) with `stripe:pi_...`.
4. Cancel a card checkout, then "Pay with card" again resumes the same session. Expire a session
   (`stripe trigger checkout.session.expired`) > the row becomes Rejected.

Not yet automated: Playwright coverage of the checkout endpoint needs a Stripe test key in the
isolated test environment.

Update (2026-10-08): unit tests also cover multi-plan checkout input and per-subscription Stripe
payment references. E2E `tests/seller-package-journey.spec.ts` now expects the review button
"Set up company & pay". UAT: pick Local B2B + International B2B in Become seller > onboard > the Local
request appears in Package Manager as Local payment, and Stripe opens for International; after paying,
it shows Active.
