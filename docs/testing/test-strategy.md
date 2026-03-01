# Test Strategy

## E2E Coverage Matrix

| Flow | Tool | Coverage |
| --- | --- | --- |
| Authentication: sign-in page render and auth mode transitions | Playwright (`tests/sign-in.spec.ts`) | Verifies `/sign-in` loads, sign-in defaults render, forgot-password form can be opened/closed, and sign-up tab switch exposes name field and submit CTA. |

## Notes

- This test intentionally validates UI contract and tab behavior without asserting credential success/failure.
