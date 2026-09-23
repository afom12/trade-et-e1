# Trade Ethiopia

TradeEthiopia is a Next.js + TypeScript ecommerce platform with Better Auth, Prisma, and PostgreSQL.

## Pre-requisites

- Node.js 20+
- npm 10+
- PostgreSQL (or Neon)

## Deployment Step

1. create A PR to merge with market then test deployment on market.tradethiopia.com 
2. if Everything works create a PR to main for final production deployment to tradethiopia.com 

## 1. Install dependencies

```bash
npm install
```

## 2. Create local environment file

Create `.env` in the project root.

```env
# App/Auth
BETTER_AUTH_SECRET=replace_with_a_long_random_secret
BETTER_AUTH_URL=http://localhost:3000

# Database
# Runtime connection string (usually pooled in shared environments)
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB_NAME?sslmode=verify-full

# Direct DB connection for Prisma CLI/migrations
DIRECT_URL=postgresql://USER:PASSWORD@HOST:5432/DB_NAME?sslmode=verify-full

# Optional Google OAuth (required only if using Google sign-in)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# SMTP (required for forgot-password email)
GMAIL= [EMAIL_ADDRESS]
GENPASSWORD= App generated password
```

## 3. Generate Prisma client

```bash
npx prisma generate
```

## 4. Apply database migrations

Use the direct DB URL for Prisma CLI operations.

```bash
DATABASE_URL="$DIRECT_URL" npx prisma migrate dev
```

## 5. Start local development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Useful commands

```bash
# Type check
npx tsc --noEmit

# Lint
npm run lint

### Running E2E Tests (Playwright)

Before running the tests, you must create a separate `.env.test` file in the project root. You can copy the variables from `sample.env.test`.

**CRITICAL**: The `DATABASE_URL` inside `.env.test` **MUST point to a totally separate database** specifically for testing. Playwright tests execute a setup script (`bun db:test:push`) that will wipe and rewrite the database schema entirely.

```bash
cp sample.env.test .env.test
```

After updating `.env.test` with your test database credentials, run:

```bash
bun run test
```

If Playwright browsers are missing:

```bash
npx playwright install
```

## Notes for contributors

- Auth route handler is at `app/api/auth/[...all]/route.ts`.
- Better Auth config is in `lib/auth.ts`.
- Reusable mailer is in `lib/sendmail.ts`.
- Prisma client is generated to `app/generated/prisma`.
