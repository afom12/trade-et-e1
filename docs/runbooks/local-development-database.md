# Local Development Database (Neon branch)

Local development must not use the shared production database. Use a Neon
branch: an instant copy of production that you can migrate and test against
without affecting the live site.

## Set up (once per feature branch)

1. In the Neon console, open the project and choose **Branches → New branch**.
   Create it from `main` (the production branch) and name it after the work, for
   example `dev-customer-journey`.
2. On the new branch, open **Connect** and copy two connection strings:
   - the **pooled** one (host contains `-pooler`) for `DATABASE_URL`;
   - the **direct** one (no `-pooler`) for `DIRECT_URL`.
3. Add them to `.env.local` (git-ignored). Leave `.env` unchanged:

   ```
   DATABASE_URL="postgresql://...-pooler..../neondb?sslmode=require"
   DIRECT_URL="postgresql://..../neondb?sslmode=require"
   ```

   Next.js reads `.env.local` before `.env`, and `prisma.config.ts` loads them in
   the same order, so the dev server and the Prisma CLI both use the branch.
4. Apply this branch's migrations to the Neon branch:

   ```
   npm run db:migrate:dev-branch
   ```

   The script refuses to run unless `.env.local` points at a database different
   from `.env`.
5. Restart `npm run dev`.

## Switching back

Remove `DATABASE_URL` and `DIRECT_URL` from `.env.local` and restart the dev
server. Delete the Neon branch when the work has shipped.

## Going to production later

The pending migrations are additive (new columns and enum values only). When
releasing, apply them to production with `npx prisma migrate deploy` (using the
production `DIRECT_URL`) **before** deploying the code that uses them. The
currently deployed code ignores the extra columns, so applying them first does
not interrupt the live site. See `chapa-payment-gateway.md` for the full
release checklist.

## Development copy of production data

When the CTO provides a production backup, it can be restored into the
development database instead of using a Neon branch:

```
pg_restore --no-owner --no-privileges --exit-on-error --dbname="<DIRECT_URL from .env.local>" <backup file>
npm run db:migrate:dev-branch
```

`--no-owner --no-privileges` skips Neon role names that don't exist in the
target. Afterwards, confirm every table's row count matches the backup.

Production backups taken before the Package Manager release contain no
Package Manager packages. Add the default catalog (Free plus Local B2B, Local
Shop, Africa B2B, International B2B and All Access in 1/6/12-month terms) with:

```
npm run db:seed:dev-packages
```

It only adds missing packages, never changes existing prices, and refuses to
run unless `.env.local` points at a database other than production.

To show the **backup's own seller packages** on the seller dashboard instead
(the team's choice for the development copy), run:

```
npm run db:import:dev-backup-packages
```

It copies each active seller package from the legacy catalog
(`service_packages`) into the Package Manager catalog with the same name, ETB
price, 12-month term and post limit. Tracks map to marketplaces with
`TRACK_MARKETPLACES` (International B2B: International, Africa, Global; Local
B2B: Local B2B, Local Shop), and the legacy feature switches map to service
codes (the reverse of `lib/company-access.ts`). The default catalog packages are
hidden (`isActive = false`), never deleted. The legacy catalog and customers'
subscriptions are not modified, and re-running skips packages already copied.

The copy is a snapshot: activity on the live site after the backup was taken
does not appear, and nothing done in development reaches customers. Ask for a
fresh backup and restore again to refresh it.

### Never email real customers from development

The copy contains real customer email addresses. In `.env.local` set one of:

- `EMAIL_DELIVERY="disabled"`: emails are logged, not sent (default);
- `EMAIL_REDIRECT_TO="team-inbox@example.com"`: every email goes to that
  inbox, with the intended recipient in the subject.

Neither is set in production, so delivery there is unchanged. Payment keys in
development must be test keys (`sk_test_…`, `CHASECK_TEST…`).

Treat the backup file as confidential: keep it out of the repository and
delete it after restoring.

## Testing Chapa payments locally (callback)

Chapa sends its payment callback and returns the buyer's browser to
`NEXT_BASE_URL` (falling back to `NEXT_PUBLIC_APP_URL`, `BETTER_AUTH_URL`, then
the request origin). Chapa cannot reach `localhost`, so for an end-to-end test:

1. Start a tunnel to the dev server, for example `ngrok http 3000`.
2. Put its current HTTPS address in `.env.local` (a free ngrok address changes
   every time the tunnel restarts):
   ```
   NEXT_BASE_URL="https://<current-tunnel>.ngrok-free.app"
   BETTER_AUTH_URL="https://<current-tunnel>.ngrok-free.app"
   ```
3. Restart `npm run dev` and open the app **through the tunnel address** (not
   `localhost`), so the sign-in cookie is still valid when Chapa sends you back.

If the tunnel is down, payments still complete: opening the Packages page (or
pressing any pay or cancel button) asks Chapa about open checkouts and activates
any that were paid (`reconcileOpenChapaPayments`). On Vercel the
`/api/cron/chapa-reconcile` sweep also runs every 5 minutes.

## Shared test site: https://tradeet-dev.vercel.app

A Vercel project (`tradeet-dev`, separate from the company Vercel team) runs
the development branch against the development database with test payment
keys, so Chapa and Stripe can reach a fixed public address.

**Trusted origins (sign-in CORS/CSRF check):** the site's own address is trusted
automatically through `NEXT_BASE_URL`, `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL`;
see "Trusted origins" below.

**Vercel environment variables** (tradeet-dev → Settings → Environment Variables):
`NEXT_BASE_URL`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` =
`https://tradeet-dev.vercel.app`; `DATABASE_URL`/`DIRECT_URL` = the development
database; `EMAIL_DELIVERY=disabled`; Chapa `CHASECK_TEST…` and Stripe `sk_test_…`
keys only. Never `NODE_TLS_REJECT_UNAUTHORIZED`.

**External dashboards** (test mode):

| Service | Setting | Value |
| --- | --- | --- |
| Chapa (test mode) | Settings → Webhooks → URL | `https://tradeet-dev.vercel.app/api/payments/chapa/webhook` |
| Chapa (test mode) | Webhook secret | same value as `CHAPA_WEBHOOK_SECRET` |
| Stripe (test mode) | Developers → Webhooks → endpoint | `https://tradeet-dev.vercel.app/api/webhook`, events `checkout.session.completed` and `checkout.session.expired`; its signing secret → `STRIPE_WEBHOOK_SIGNING_SECRET` |
| Google Cloud (OAuth client) | Authorized JavaScript origins | `https://tradeet-dev.vercel.app` |
| Google Cloud (OAuth client) | Authorized redirect URIs | `https://tradeet-dev.vercel.app/api/auth/callback/google` |

The per-payment Chapa callback and return addresses are built from
`NEXT_BASE_URL` automatically; nothing to register for them.

**Publishing an update:** commit, refresh the upload copy (`git archive HEAD`
with `vercel.json` cron set to daily, the Hobby plan limit), then in that
folder run `npx vercel@latest deploy --prod`. The project must not be
connected to a Git repository (Settings → Git), so only these uploads deploy.

## Trusted origins (CORS) without code changes

`lib/trusted-origins.ts` builds better-auth's `trustedOrigins`, the list of
sites allowed to call the sign-in API:

- built in: `https://tradethiopia.com`, `https://www.tradethiopia.com`, and
  local dev servers (`localhost`/`127.0.0.1`/`[::1]` on ports 3000 and 3001)
  outside production;
- the app's own address from `NEXT_BASE_URL`, `NEXT_PUBLIC_APP_URL` and
  `BETTER_AUTH_URL`;
- **`TRUSTED_ORIGINS`**: any extra sites, separated by commas, spaces or new
  lines, set per environment (`.env.local`, Vercel environment variables):

  ```
  TRUSTED_ORIGINS="https://tradeet-dev.vercel.app, https://staging.tradethiopia.com"
  ```

Entries are normalized to `scheme://host[:port]` and de-duplicated. Wildcards,
paths, credentials, non-http(s) schemes and plain `http://` (except localhost)
are ignored and logged as `[auth] Ignoring TRUSTED_ORIGINS entry …`, so a typo
never opens sign-in to every site. The list is computed once at startup:
restart or redeploy after changing it.
