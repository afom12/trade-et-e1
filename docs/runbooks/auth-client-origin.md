# Auth Client Origin Runbook

## Goal

Keep Better Auth client requests same-origin in browser environments to avoid cross-origin session polling issues.

## Current Rule

- `lib/auth-client.ts` uses `createAuthClient()` with no hardcoded `baseURL`.
- Browser requests resolve against the active site origin automatically.

## Why

- Hardcoding `http://localhost:3000` can break session checks when app/tests run via `127.0.0.1` or other hostnames.
- Same-origin avoids CORS/session-cookie mismatches and improves Playwright stability across browsers.
