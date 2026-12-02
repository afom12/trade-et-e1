# Password Reset Email Runbook

## Required Environment Variables

- `SMTP_HOST`
- `SMTP_PORT` (default `587`)
- `SMTP_SECURE` (`true` or `false`)
- `SMTP_USER` (optional if relay is unauthenticated)
- `SMTP_PASS` (optional if relay is unauthenticated)
- `SMTP_FROM` (default fallback: `no-reply@tradeethiopia.local`)

## Runtime Behavior

- `lib/auth.ts` configures Better Auth `emailAndPassword.sendResetPassword`.
- Reset emails are sent via Nodemailer when `request-password-reset` is called.
- The UI always shows a generic success message for accepted requests, whether
  or not the email belongs to an account.
- Reset links expire after one hour. Invalid and expired links return the user
  to the request form, where they can request a replacement.

## Failure Modes

- Missing `SMTP_HOST` causes reset-email attempts to fail with server error.
- Incorrect SMTP credentials result in mail transport errors.

## Verification

1. Open `/sign-in`
2. Click **Forgot password?**
3. Submit a known account email
4. Confirm reset email arrives and link leads to `/sign-in?token=...`
5. Submit a new password and verify sign-in works
6. Re-open the same link and confirm it is rejected as invalid
7. Confirm sessions that existed before the reset no longer authorize requests
