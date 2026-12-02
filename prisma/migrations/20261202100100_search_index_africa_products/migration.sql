-- Africa Trade search in PostgreSQL, part B1. ONE statement only: Prisma runs a
-- migration file as one script, and CREATE INDEX CONCURRENTLY cannot run inside
-- the transaction a multi-statement script implies (verified, error 25001).
-- Additive; reads and writes continue while it builds; data impact: none.
-- The expression must stay identical to the query in
-- features/africa-trade/server/search-postgres.ts or the index is not used.
CREATE INDEX CONCURRENTLY IF NOT EXISTS "africa_products_search_doc_idx" ON "africa_products" USING gin (to_tsvector('simple'::regconfig, public.search_normalize(coalesce("title", '') || ' ' || coalesce("category", '') || ' ' || coalesce("seller", '') || ' ' || coalesce("description", '') || ' ' || coalesce("packaging", '') || ' ' || coalesce("hsCode", '')))) WHERE "status" = 'APPROVED';
