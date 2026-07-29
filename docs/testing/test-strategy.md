# Test Strategy

## E2E Coverage Matrix

| Flow | Tool | Coverage |
| --- | --- | --- |
| Local marketplace landing page and database feed | Playwright (`tests/local-marketplace.spec.ts`) | Verifies the public storefront and confirms the local marketplace API identifies PostgreSQL as its source and returns seeded products. |
| Admin product moderation | API mutation smoke check plus admin Playwright flow | Temporarily changes and restores one B2B and one local product status, toggles and restores the B2B featured flag, and confirms each mutation is read back from PostgreSQL. The UI flow covers the 40-record page boundary and responsive moderation table. |
| Authentication: sign-in page render and auth mode transitions | Playwright (`tests/sign-in.spec.ts`) | Verifies `/sign-in` loads, sign-in defaults render, "Continue with Google" is present, forgot-password form can be opened/closed, and sign-up tab switch exposes name fields and create-account CTA. |
| Authentication: logged-in redirect guard on sign-in route | Playwright (`tests/sign-in.spec.ts`) | Creates a unique user by sign-up, verifies redirect to `/`, then confirms authenticated navigation to `/sign-in` redirects back to home. |
| Admin company verification route access control | Playwright (`tests/company-verifications.spec.ts`) | Verifies `/dashboard/company-verifications` redirects unauthenticated users to `/sign-in`, and redirects signed-in non-admin users back to `/`. |
| Admin company verification workflow | Playwright (`tests/company-verifications.spec.ts`) | Verifies admin can view a seeded company in the table, open review page, submit a document verification check, and that approval is blocked when any document latest check is not `PASS`. |
| Package catalogs, seller setup, and live entitlement presentation | Playwright (`tests/packages-and-leads.spec.ts`) | Mocks live package API responses, verifies Local and International catalogs switch independently with the seller audience filter, confirms structured package capabilities render, requires sign-in for online payment, verifies the eligible seller company ID is passed to the existing checkout endpoint, and confirms an active service package removes repeat-payment actions. Marketplace supplier-access grids are scoped to buyer packages before presenting the same Stripe checkout action. |
| Admin package/payment service separation | Typecheck, scoped lint, and admin UAT | Verify `/dashboard/service-packages` and `/dashboard/packages` independently request and display `LOCAL_B2B` and `INTERNATIONAL_B2B`; confirm Stripe-active records remain non-actionable and offline pending records retain approve/reject controls. |
| Contextual first-visit page guides | Playwright (`tests/page-guides.spec.ts`) | Verifies the Buyer guide opens on first visit, completion survives reload through its versioned local-storage key, and the help control can replay the guide. Supplier and Admin route mappings are covered by typecheck, scoped lint, and route-level UAT. |

## Notes

- This suite intentionally validates UI contract and auth-route behavior without asserting external provider success/failure.
- Playwright specs that instantiate `PrismaClient` must call `prisma.$disconnect()` in `test.afterAll` to prevent hanging workers/open-handle timeouts at the end of runs.
