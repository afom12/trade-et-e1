# Feature: Password Reset on Sign-In

## User Behavior

- On `/sign-in`, users can click **Forgot password?** from the sign-in form.
- Users submit their account email to request a reset link.
- If a valid reset token is present (`/sign-in?token=...`), the page shows a reset-password form.
- After a successful reset, users return to normal sign-in mode and can log in with the new password.

## Product Notes

- The reset request response is intentionally generic to avoid user-enumeration leaks.
- Existing sessions are revoked after password reset.
- Token expiry defaults to one hour.
