# Test Strategy

## E2E Coverage Matrix

| Flow | Tool | Coverage |
| --- | --- | --- |
| Authentication: sign-in page render and auth mode transitions | Playwright (`tests/sign-in.spec.ts`) | Verifies `/sign-in` loads, sign-in defaults render, "Continue with Google" is present, forgot-password form can be opened/closed, and sign-up tab switch exposes name fields and create-account CTA. |
| Authentication: logged-in redirect guard on sign-in route | Playwright (`tests/sign-in.spec.ts`) | Creates a unique user by sign-up, verifies redirect to `/`, then confirms authenticated navigation to `/sign-in` redirects back to home. |

## Notes

- This suite intentionally validates UI contract and auth-route behavior without asserting external provider success/failure.
