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

## Delivery

- Reset email delivery is implemented with Nodemailer through `emailAndPassword.sendResetPassword` in `lib/auth.ts`.

## Google Sign-In Flow

The sign-in page starts Better Auth Google OAuth through:

1. `POST /api/auth/sign-in/social`
2. `GET /api/auth/callback/google`

Required deployment configuration:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- Google OAuth authorized redirect URI: `{BETTER_AUTH_URL}/api/auth/callback/google`

For production, use `https://market.tradethiopia.com/api/auth/callback/google`.

## Admin Impersonation Flow (Better Auth Admin Plugin)

Impersonation is enabled through Better Auth Admin plugin endpoints:

1. `POST /api/auth/admin/impersonate-user`
2. `POST /api/auth/admin/stop-impersonating`

The dashboard users actions menu calls these via `authClient.admin.*`:
- `authClient.admin.impersonateUser({ userId })`
- `authClient.admin.stopImpersonating()`
