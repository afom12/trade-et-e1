# Feature: Password Reset on Sign-In

## User Behavior

- On `/sign-in`, users can click **Forgot password?** from the sign-in form.
- Users submit their account email to request a reset link.
- If a valid reset token is present (`/sign-in?token=...`), the page shows a reset-password form.
- Reset links take priority over normal signed-in redirects, so opening a link
  in a browser with an existing session never sends the user into workspace or
  business-track onboarding before the password is changed.
- Invalid or expired email links return users to the request form with clear recovery guidance.
- After a successful reset, users return to normal sign-in mode and can log in with the new password.
- After signing in with the new password, `/mydashboard` resolves the same
  persisted role and company memberships used before the reset. Completed
  users return to their existing workspace; the role/business-track chooser is
  reserved for accounts with no saved role and no active company membership.

## Product Notes

- The reset request response is intentionally generic to avoid user-enumeration leaks.
- Existing sessions are revoked after password reset.
- Token expiry defaults to one hour.
- New passwords must contain 8–128 characters. Password managers are supported through standard autocomplete fields.
- A consumed token cannot be reused.
