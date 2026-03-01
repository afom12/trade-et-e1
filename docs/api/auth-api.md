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
