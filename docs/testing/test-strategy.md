# Test Strategy

## E2E Coverage Matrix

| Flow | Tool | Coverage |
| --- | --- | --- |
| Local marketplace landing page and database feed | Playwright (`tests/local-marketplace.spec.ts`) | Verifies the public storefront and confirms the local marketplace API identifies PostgreSQL as its source and returns seeded products. |
| Admin product moderation | API mutation smoke check plus admin Playwright flow | Temporarily changes and restores one B2B and one local product status, toggles and restores the B2B featured flag, and confirms each mutation is read back from PostgreSQL. The UI flow covers the 40-record page boundary and responsive moderation table. |
| Authentication: sign-in page render and auth mode transitions | Playwright (`tests/sign-in.spec.ts`) | Verifies `/sign-in` loads, sign-in defaults render, "Continue with Google" is present, forgot-password form can be opened/closed, and sign-up tab switch exposes name fields and create-account CTA. |
| Authentication: server-side post-auth workspace resolution | Playwright (`tests/sign-in.spec.ts`) | Creates a unique user by sign-up, verifies navigation to the `/mydashboard` role/workspace resolver, then confirms the server redirects an authenticated `/sign-in` request back to that resolver without rendering the sign-in UI. |
| Dashboard destination selection | Node unit tests (`unit/dashboard-destination.test.ts`) | Verifies single Buyer, Seller, or Admin access auto-opens the only authorized dashboard, while buyer-plus-seller, buyer-plus-admin, and multiple-seller combinations require the server-rendered workspace chooser. |
| Seller verification onboarding | Playwright (`tests/onboarding.spec.ts`) | Verifies a company remains Draft until required files are stored and final submission creates an In Review verification record. |
| Subscription reminders | Unit/API coverage | Verifies cron-secret rejection, milestone selection, unique delivery claims, aggregate-only responses, and failed-email retry behavior. |
| Public API rate limiting | Unit/API coverage | Verifies authenticated/IP identity selection, fixed windows, durable counters, `429`, and `Retry-After`. |
| Package catalog context | Unit/API coverage | Verifies buyer-only, seller-only, and multi-role audience resolution. |
| Buyer sourcing catalog boundary | Component/E2E coverage | Buyer dashboard filters package cards to `audience=BUYER` and labels supplier unlocks as a buyer entitlement. |
| Buyer package entitlement validation | Unit/API coverage | Verifies paid buyer features default off, remain independently selectable, and are enforced for buying requests, saved products, supplier profiles, contact unlocks, direct inquiries and replies. AI Supplier Matching remains unavailable. |
| Buyer package locked-state UX | Unit and focused package Playwright coverage | Verifies inactive, expired and disabled packages revoke buyer features; package cards use simple feature names and limits; locked dashboard, mobile, messaging and saved-product actions route buyers to matching package choices without deleting historical data. |
| Admin company verification route access control | Playwright (`tests/company-verifications.spec.ts`) | Verifies `/dashboard/company-verifications` redirects unauthenticated users to `/sign-in`, and redirects signed-in non-admin users back to `/`. |
| Admin company verification workflow | Playwright (`tests/company-verifications.spec.ts`) | Verifies admin can view a seeded company in the table, open review page, submit a document verification check, and that approval is blocked when any document latest check is not `PASS`. |
| Package catalogs, seller setup, and live entitlement presentation | Playwright (`tests/packages-and-leads.spec.ts`) | Mocks live package API responses, verifies Local and International catalogs switch independently with the seller audience filter, confirms structured package capabilities render, verifies package callback actions create pending buyer requests, keeps card payment available for pending requests while preventing duplicate callbacks, requires sign-in for online payment, verifies the eligible seller company ID is passed to the existing checkout endpoint, and confirms an active service package removes repeat-payment actions. Marketplace supplier-access grids are scoped to buyer packages before presenting the same Stripe checkout action. |
| Buyer payment and subscription management | Typecheck, unit tests, and focused package Playwright coverage | The buyer dashboard consumes authenticated package history, filters out company/seller records, presents safe payment metadata and effective expiry state, and only offers renewal after expiry or cancellation. Checkout-return polling remains covered by the shared package payment flow. |
| Admin subscription lifecycle actions | Unit validation plus admin dashboard E2E | Valid actions are restricted to approve, reject, cancel, and reactivate. The API rejects invalid status transitions; cancellation revokes access without deleting payment history, while reactivation resets the access window and allowance and expires conflicting active coverage. |
| Admin subscription package reassignment | Unit validation, API checks, and admin UAT | Package changes require a target package and only allow active replacements with the same audience and track. Status, access dates, and payment reference remain intact while allowance and entitlements switch immediately. |
| Package entitlement boundary | Unit access-policy tests and focused package flows | Active, unexpired access is the only status that unlocks features. Server routes additionally enforce the matching buyer/seller audience, Local/International track, configured entitlement flag, and remaining quota. Regression coverage checks pending, cancelled, expired, and active status evaluation. |
| Seller package feature switches | Unit package-validation tests plus seller API/package flows | New seller packages default every paid capability off. Admin-selected switches remain independent, while runtime APIs enforce posting, visibility, profiles, inquiries, inbox, messaging, and demand-response access separately. Existing seller packages are migration-backfilled to preserve delivered behavior. |
| Inactive seller feature UX and privacy | Typecheck, API tests, and seller dashboard E2E | Locked inbox/thread responses contain no private lead or message content; the UI shows protected placeholders and upgrade CTAs. Approved products disappear from public feeds while remaining visible to their owner as hidden, and posting routes require the posting entitlement. |
| Seller listing entitlement contract | Typecheck and seller listing UAT | Local and international listing APIs expose the exact seller package field names, and an active `sellerCanPostProducts` switch enables the Post Product action. |
| B2B supplier profile entitlement | API/component coverage and B2B UAT | The landing-page supplier grid uses real server-filtered companies. Seller and buyer profile-view switches reveal identity/profile navigation, while buyer contact grants independently control private contact details. |
| Admin package/payment service separation | Typecheck, scoped lint, and admin UAT | Verify `/dashboard/service-packages` and `/dashboard/packages` independently request and display `LOCAL_B2B` and `INTERNATIONAL_B2B`; confirm Stripe-active records remain non-actionable and offline pending records retain approve/reject controls. |
| Contextual first-visit page guides | Playwright (`tests/page-guides.spec.ts`) | Verifies the Buyer guide opens on first visit, completion survives reload through its versioned local-storage key, and the help control can replay the guide. Supplier and Admin route mappings are covered by typecheck, scoped lint, and route-level UAT. |

## Running the Suites

| Command | Scope |
| --- | --- |
| `npm run test:unit` | All `unit/**/*.test.ts` `node:test` suites, discovered by `scripts/run-unit-tests.mjs`. |
| `npm run db:test:push` | Syncs the Prisma schema to the test database. |
| `npm test` | Runs `db:test:push`, then the Playwright suite. |

- Test-database setup requires a local `.env.test` copied from `sample.env.test`.
  It must define **both** `DATABASE_URL` and `DIRECT_URL` — `prisma.config.ts`
  resolves the CLI datasource from `DIRECT_URL`, and the Prisma CLI aborts with
  `Missing required environment variable: DIRECT_URL` when it is absent. CI sets
  both in `.github/workflows/playwright.yml`.
- `prisma.config.ts` loads `.env.test` only when `NODE_ENV=test`. The test
  scripts set it via `scripts/with-test-env.mjs` rather than a POSIX `NODE_ENV=`
  prefix, which is not portable to Windows and would otherwise silently point
  the Prisma CLI at the development database.
- Unit suites are discovered recursively rather than by shell glob, because
  cmd.exe does not expand `unit/*.test.ts`.

## Notes

- This suite intentionally validates UI contract and auth-route behavior without asserting external provider success/failure.
- Playwright specs that instantiate `PrismaClient` must call `prisma.$disconnect()` in `test.afterAll` to prevent hanging workers/open-handle timeouts at the end of runs.
