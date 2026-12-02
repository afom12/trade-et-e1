# Package marketplace section verification

Run `npm run test:unit` for validation, including reserved and malformed slugs.
Run `npx playwright test tests/new-pkgcontroller.spec.ts --project=chromium`
against a validated, migrated test database. The flow creates a section through
the admin UI, reloads it, rejects duplicate slugs and unauthorized writes, creates
a package inside the new card, verifies isolation from standard cards, then
edits and archives the package. Test records are preserved.

The flow also checks that Create package is enabled on a new card and opens a
visible dialog. It changes standard and custom package services, saves and reopens
the editor, and verifies those selections and an edited standard listing limit.
