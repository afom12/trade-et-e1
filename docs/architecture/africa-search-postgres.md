# Africa Trade search in PostgreSQL

Status: implemented and tested on local databases only (branch `dev3`). Not applied to any shared
or production database.

## Summary

Africa Trade search used to load **every** public listing into memory on each search and score
them in TypeScript. Next.js does not cache anything over 2 MB, so beyond roughly 2,000–3,000
listings the whole catalogue was re-read on every search. Measured on synthetic data: **3.5 s per
search at 50k listings and 15–16 s at 200k** (145 MB built per search).

Now PostgreSQL finds the candidates with a full-text index and only those rows are loaded and
ranked by the **same, unchanged** TypeScript ranker. At 200k listings every measured search takes
**23 ms – 1.04 s**. Search results are identical to the old engine whenever a search matches up to
1,200 listings per source; for very broad searches see "Broad searches" below.

## How it works

1. **Query plan (TypeScript, `features/africa-trade/lib/search-plan.ts`).** The query is normalised
   exactly as before (Batch 1–3 rules: plurals, number + unit, Amharic, synonyms). Each word becomes
   a set of full-text alternatives: itself (as a prefix from 3 letters), its "-ies" plural, its
   synonyms from `data/search-synonyms.ts`, and the vocabulary words the existing typo rule accepts.
2. **Candidates (PostgreSQL, `server/search-postgres.ts`).** Indexed full-text queries return at
   most 1,200 candidate ids per source (catalogue listings, supplier posts). All values are bound
   parameters; search words only ever contain `a-z`, `0-9` and Ge'ez letters.
3. **Ranking (TypeScript, unchanged).** The candidates are loaded through the existing public
   visibility policy and ranked by `lib/fuzzy.ts` / `lib/index-search.ts`. So the strict typo rules,
   "real listings before samples", the "closest matches" fallback, filters and sorts all behave as
   before.

Engine choice: `AFRICA_SEARCH_ENGINE=postgres` (default) or `memory` (the old engine, kept for
rollback). If the postgres engine throws (for example, migrations not applied), the error is logged
as `[africa-search] postgres engine failed` and the memory engine answers, so search keeps working.

API and pages are unchanged: same routes, same response shapes.

## Database changes (additive only)

| Migration | What it does | Lock / impact |
| --- | --- | --- |
| `20261202100000_search_postgres_functions` | `CREATE EXTENSION IF NOT EXISTS pg_trgm, unaccent`; functions `search_unaccent()` and `search_normalize()` (the SQL twin of `normalizeText()`) | Catalogue only, milliseconds. No data touched. |
| `20261202100100_search_index_africa_products` | `CREATE INDEX CONCURRENTLY` GIN full-text index on approved catalogue listings | Reads and writes continue while it builds |
| `20261202100200_search_index_b2b_products` | Same for approved supplier posts | Same |
| `20261202100300_search_index_company_name` | Same for company display names | Same |

No columns, triggers or data changes, so there is no backfill: existing rows are indexed when each
index is built, and PostgreSQL keeps the indexes current on every insert and update. Write cost
measured at 200k listings: **1.31 ms per insert with all indexes vs 0.63 ms with none**.

Notes for reviewers:

- **One statement per index migration file, on purpose.** Prisma sends a migration file as one
  script; a file with more than one statement runs as a transaction, and `CREATE INDEX CONCURRENTLY`
  then fails (verified locally: error `25001 CREATE INDEX CONCURRENTLY cannot run inside a
  transaction block`). A file with only that statement applies fine with `prisma migrate deploy`.
- **No trigram indexes.** Trigram similarity misses common transposition typos (measured:
  `similarity('cooca','cocoa') = 0.20`, `similarity('sesmae','sesame') = 0.27`, both below the 0.3
  threshold), so typo matching instead uses the existing TypeScript rule against a vocabulary of
  title, category and company-name words read from PostgreSQL (cached for one hour).
- **`search_normalize()` is PL/pgSQL with `COST 500`, on purpose.** As a plain SQL function it is
  inlined, the planner underestimates it and chose sequential scans (676 ms vs 30 ms measured).
- **Prisma does not see expression indexes.** `prisma migrate diff` against a database with these
  indexes reports no drift (verified), so `db push` / generated migrations do not try to drop them.
  As always, inspect generated migration SQL before applying.
- `prisma.config.ts` loads `.env` and `.env.local` **with override**, so any Prisma CLI command run
  in a checkout targets the database in that checkout's `.env.local`, whatever the shell says.

## Results

### Parity (old engine vs new, same database)

Run with `integration/africa-search-parity.test.ts` (see "Local development").

- **Local test database (real local data): 27/27 identical** — every query in the list (rice, salt,
  shea buter, cooca beans, 100 hp, shoes, ቡና, buna, selit, jebena, coffee pot, co, !!!, premium,
  helicopter, plus country / category / price / name variants), suggestions, related products, and
  the SQL-vs-TypeScript normalisation check.
- **Synthetic data:** every search that stays under 1,200 matches per source is identical. The
  synthetic sets are deliberately dense (each product name repeated ~1,300 times at 50k and ~6,000
  times at 200k), so most queries there exceed the limit; see the next section.
- Differences appear only in **broad searches** (below).

### Broad searches (more than 1,200 matches per source)

To keep cost bounded, only the 1,200 best candidates per source are ranked. "Best" mirrors the
ranker in SQL: real before sample, the words as typed before synonyms/typos, shorter titles first,
then newest. Effects, measured at 50k listings:

- Most broad searches still return **identical first 10 pages** (rice, salt, shea buter, 100 hp,
  shoes, selit, shea in Ghana, tractor in machinery).
- Searches dominated by synonyms or phrases ("ቡና" / "buna" with 10,884 matches, "jebena" /
  "coffee pot"), and very common words ("premium": half the catalogue) can order the first page
  differently, because SQL cannot weigh synonyms exactly as the ranker does.
- A price or name sort over a broad search sorts the best 1,200 matches, not all of them.
- The total shown is the number of matches among the candidates (a lower bound).
- At 200k synthetic listings (thousands of near-identical titles per product), the first page
  matched for 8 of 18 queries (rice, salt, shea buter, cooca beans, co, shea in Ghana, coffee by
  name, helicopter) and differed for 10. Cause: among thousands of equally scored listings the
  ranker picks the top by details SQL cannot reproduce exactly (exact-title and "starts with"
  bonuses, word-count coverage, and a `source:id` tie-breaker), so the 1,200 candidates kept are
  not always the ones the ranker would put first.

**Decision (2026-12-02): accepted.** Very broad searches rank the best 1,200 candidates per
source with the same rules; all searches below that limit are identical to the old engine.

**Known limitation / follow-up (option 2):** for searches with more than 1,200 matches per source,
the first page can differ from the old engine. Follow-up: mirror the ranker's title bonuses in the
SQL candidate ordering (exact title, title starts with the query, title word count) so the 1,200
candidates kept are closer to the ranker's own top results. This reduces the differences but cannot
guarantee them away; re-run `integration/africa-search-parity.test.ts` on a dense dataset to measure
the effect.

The alternative, exact results for every search, was measured: it costs up to **9.6 s** at 200k
listings for a word matching half the catalogue (because every match must be loaded and ranked),
so the limit stays.

### Performance

Synthetic data, local PostgreSQL 16 (median of 5 runs, vocabulary cached as in the app):

| Query | Matches at 200k | Old engine | New engine |
| --- | --- | --- | --- |
| shea buter | 12,055 | 15.7 s | 0.61 s |
| cooca beans | 2,964 | 16.1 s | 0.29 s |
| ቡና | 43,539 | 15.4 s | 1.04 s |
| coffee pot | 16,471 | 16.1 s | 0.72 s |
| 100 hp | 8,900 | 15.3 s | 0.41 s |
| premium | 91,832 | 15.7 s | 1.02 s |
| helicopter | 0 | 15.3 s | 0.02 s |

`EXPLAIN (ANALYZE, BUFFERS)` confirms the candidate queries use `africa_products_search_doc_idx`,
`b2b_products_search_doc_idx` and `Company_search_name_idx` (combined with the existing `companyId`
index where a supplier name matches). Example at 50k: catalogue candidates for "shea buter"
**40 ms** (`Bitmap Index Scan on africa_products_search_doc_idx`).

The vocabulary for typo matching takes 6.8 s to rebuild at 200k listings; it is cached for one hour
and Next.js serves the cached copy while it refreshes, so searches do not wait for it after the
first one. A brand-new word is found by exact spelling immediately, and by misspelling within the
hour.

## Production steps

These are for whoever owns production. Nothing here has been run against production.

### 1. Read-only checks (before anything else)

```sql
SHOW server_version;
SELECT datcollate, datctype FROM pg_database WHERE datname = current_database();
SELECT name, default_version, installed_version FROM pg_available_extensions WHERE name IN ('pg_trgm', 'unaccent');
SELECT to_tsvector('simple', 'ቡና ከሲዳማ coffee');  -- expect the words ቡና, ከሲዳማ, coffee
SELECT (SELECT count(*) FROM africa_products) AS catalogue, (SELECT count(*) FROM b2b_products) AS posts, (SELECT count(*) FROM "Company") AS companies;
```

`unaccent` must be available and the migration role must be allowed to create extensions (on Neon,
the default `neon_superuser` role can). If the locale differs from local (`English_United
States.1252`), run the parity test against a Neon branch first.

### 2. Backup

Create a Neon branch (instant point-in-time copy) of production, or take the usual backup. No data
is changed by these migrations, but a branch also gives a place to run the parity test on real data.

### 3. Apply

From a clean checkout with no `.env.local` pointing elsewhere, with `DIRECT_URL` set to the
**direct (non-pooled)** production URL:

```bash
npx prisma migrate deploy
```

Migration A takes milliseconds. Each index migration builds `CONCURRENTLY`: reads and writes
continue; it takes roughly as long as reading the table twice.

### 4. Verify

```sql
SELECT c.relname, i.indisvalid, i.indisready
FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
WHERE c.relname LIKE '%search%';
```

All three must show `indisvalid = true`. If a concurrent build fails, it leaves an INVALID index and
Prisma marks that migration failed. Rebuild it with `REINDEX INDEX CONCURRENTLY <name>;`, then
`npx prisma migrate resolve --applied <migration name>`.

### 5. Roll out

Recommended: deploy the code with `AFRICA_SEARCH_ENGINE=memory` (identical to today), confirm the
indexes, then switch to `postgres` and watch logs for `[africa-search] postgres engine failed`.

### Rollback

Set `AFRICA_SEARCH_ENGINE=memory` and restart: search returns to the old engine immediately. The
functions and indexes can stay (they are only read by the new engine); removing them would need
`DROP` statements, which `AGENTS.md` treats as destructive, so only with explicit approval. No data
is ever changed, so there is nothing to restore.

## Risks

| Risk | Mitigation |
| --- | --- |
| `search_normalize()` and `normalizeText()` drift apart | The parity test compares both on tricky input |
| Production locale differs from local | Read-only check above; Amharic retrieval relies on full-text search, which works under both |
| Broad searches order differently from the old engine | Documented above; first pages match for most; exact mode measured as too slow |
| Vocabulary rebuild cost grows with the catalogue | Hourly, served stale while refreshing; only typo matching depends on it |
| Hand-written SQL | Parameterised throughout (`Prisma.sql`); only constant index expressions are raw |

## Local development

- The local test database is built with `prisma db push`, which does not run SQL migrations. After
  `npm run db:test:push`, apply the four search migrations with
  `npx prisma db execute --url <local url> --file prisma/migrations/<name>/migration.sql`.
  Without them, the postgres engine falls back to the memory engine (and logs why).
- Parity test (local databases only; it refuses anything else):

  ```bash
  PARITY_DATABASE_URL=postgresql://…@127.0.0.1:5432/trade_et_e_test npx tsx --test integration/africa-search-parity.test.ts
  ```

- The synthetic performance database `trade_et_e_perf` exists only on the developer machine. To
  remove it: `psql -h 127.0.0.1 -U postgres -c "DROP DATABASE trade_et_e_perf;"`.
