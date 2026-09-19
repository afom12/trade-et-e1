# Auth API

## Password Reset Flow (Better Auth)

The sign-in page now uses Better Auth password reset endpoints:

1. `POST /api/auth/request-password-reset`
2. `GET /api/auth/reset-password/:token` (callback redirect)
3. `POST /api/auth/reset-password`

## Request/Response Contracts

### Request reset email

- Endpoint: `POST /api/auth/request-password-reset`
- Body:
  - `email` (string, required)
  - `redirectTo` (string, optional)
- Response:
  - `status` (boolean)
  - `message` (string)

### Reset password

- Endpoint: `POST /api/auth/reset-password`
- Body:
  - `token` (string, required)
  - `newPassword` (string, required)
- Response:
  - `status` (boolean)

The callback redirects to `/sign-in?token=...` for a valid token or
`/sign-in?error=INVALID_TOKEN` for a missing, expired, or invalid token. After a
successful reset, the UI returns to `/sign-in?passwordReset=success`. Tokens
expire after one hour, are single-use, and a successful reset revokes the
user's existing sessions.

## Delivery

- Reset email delivery is implemented with Nodemailer through `emailAndPassword.sendResetPassword` in `lib/auth.ts`.

## Google Sign-In Flow

The sign-in page starts Better Auth Google OAuth through:

1. `POST /api/auth/sign-in/social`
2. `GET /api/auth/callback/google`

## Post-authentication routing

- Email sign-in and sign-up create the Better Auth session without changing the
  existing authentication endpoints.
- With no protected-page callback, the browser performs one document navigation
  to `/mydashboard`, where the server resolves roles and active company
  memberships before rendering a destination.
- Safe same-origin `callbackUrl` paths remain supported. External and
  protocol-relative callback values fall back to `/mydashboard`.
- Authenticated requests to `/sign-in` are redirected by the server before the
  sign-in client renders.
- If the session cookie becomes visible immediately after the client has
  rendered, the sign-in client performs the same document-navigation fallback
  and displays only `Opening your dashboard...`.
- Callback values pointing back to `/sign-in` or `/admin/login` fall back to
  `/mydashboard`, preventing post-authentication redirect loops.

Required deployment configuration:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- Google OAuth authorized redirect URI: `{BETTER_AUTH_URL}/api/auth/callback/google`

For production, use `https://tradethiopia.com/api/auth/callback/google`.

## Admin Impersonation Flow (Better Auth Admin Plugin)

Impersonation is enabled through Better Auth Admin plugin endpoints:

1. `POST /api/auth/admin/impersonate-user`
2. `POST /api/auth/admin/stop-impersonating`

The dashboard users actions menu calls these via `authClient.admin.*`:
- `authClient.admin.impersonateUser({ userId })`
- `authClient.admin.stopImpersonating()`

## Admin session check

`GET /api/admin/session` returns `200` with the authenticated admin summary,
`401` without a session, and `403` for a signed-in non-admin. The admin login
screen uses this server-authoritative check before redirecting to `/dashboard`.
