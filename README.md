# Trade Ethiopia (trade-et-e)

TradeEthiopia is a Next.js + TypeScript ecommerce platform with Better Auth, Prisma, and PostgreSQL.

## Prerequisites

- Node.js 20+
- npm 10+
- PostgreSQL (or Neon)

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
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB_NAME

# Direct DB connection for Prisma CLI/migrations
DIRECT_URL=postgresql://USER:PASSWORD@HOST:5432/DB_NAME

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

# Playwright tests
npx playwright test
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
