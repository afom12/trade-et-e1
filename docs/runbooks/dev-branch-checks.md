# Dev branch checks and blocked deployments

## Vercel CLI deployment payload

Deploy from the intended checked-out branch and confirm its HEAD matches the
remote branch before running `vercel deploy --prod`. The root `.vercelignore`
excludes local Next.js builds, Playwright builds, dependencies, reports, tests,
and environment files. Runtime assets under `public/` remain included. If a CLI
upload unexpectedly contains hundreds of megabytes, stop and verify these
exclusions before retrying.

A failed check on a pull request does not mean the Git push failed. Compare the
PR head SHA with `git rev-parse HEAD` before retrying a push.

## GitHub Actions account blocker

PR #58 at commit `377f9f2d326e005aae79f2b729b0473195e13974` failed before
the Playwright job started. Run `36435683427`, job `108972883359`, reports
that recent account payments failed or the spending limit needs to be increased.
The repository owner must inspect GitHub **Billing & plans**, resolve the payment
or spending-limit restriction, then rerun the failed job. Changing application
code cannot resolve this account restriction.

The Playwright workflow supports manual dispatch and pushes to `dev`, `main`,
and `master`, plus PRs targeting `main` or `master`. A push to an open `dev` PR
can therefore trigger both push and PR runs.

## Vercel blocked deployments

Both `trade-et-e` and `tradethiopia` reported **Deployment was blocked** on
the same commit. GitHub's status does not include the underlying reason.
Open each deployment in the Vercel team dashboard and inspect its blocking
message. Resolve the specific account, authorization, or project restriction
reported there before retrying. Do not assume a build error or change commit
authorship to work around access controls.

## CI database safety

The workflow creates an ignored `.env.test` from its explicit CI environment,
using only the ephemeral PostgreSQL service database `tradeet_test`. It runs
`npm run db:test:push`, which validates isolation before synchronizing the
schema. No data-loss override is permitted. Expected data impact: create the
schema in the empty CI database; never reset or remove stored records. Prisma
client generation runs through the existing `npm ci` postinstall hook.

For local E2E runs, copy `sample.env.test` to `.env.test` and configure a
separate test database before running `npm test`. Never substitute development
or production database credentials to bypass the preflight.
