# Package Manager report filter checks

Unit tests in `unit/package-manager-admin-filters.test.ts` verify combined search/status, effective expiration, company/package constraints, reset and invalid input.

Run `npx playwright test tests/new-pkgcontroller.spec.ts --project=chromium --reporter=line` with a dedicated `.env.test` database. The suite verifies that Sales & revenue excludes Payment history, the new tab opens the ledger, the Package select is disabled until a Marketplace is chosen and then lists only that marketplace's packages, the API marketplace filter matches/excludes the LOCAL_B2B payment and rejects invalid marketplaces, `view=summary`/`view=payments` return only their part (invalid view is 400), and package/currency filters return empty USD results and the matching ETB payment.

Manual checks: apply an inclusive single-day range; reject inverted/over-366-day ranges; change an unsubmitted date/package draft then reset it; paginate and apply a filter to return to page one. On Requests & subscriptions combine an expired status with a matching customer search and verify active/unexpired rows stay excluded.
