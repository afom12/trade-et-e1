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

## Notes

- This suite intentionally validates UI contract and auth-route behavior without asserting external provider success/failure.
- Playwright specs that instantiate `PrismaClient` must call `prisma.$disconnect()` in `test.afterAll` to prevent hanging workers/open-handle timeouts at the end of runs.
