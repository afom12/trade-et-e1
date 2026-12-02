-- Africa Trade search in PostgreSQL, part B2 (supplier posts). ONE statement
-- only (see part B1). Additive; non-blocking; data impact: none.
CREATE INDEX CONCURRENTLY IF NOT EXISTS "b2b_products_search_doc_idx" ON "b2b_products" USING gin (to_tsvector('simple'::regconfig, public.search_normalize(coalesce("productName", '') || ' ' || coalesce("description", '') || ' ' || coalesce("quality", '')))) WHERE "status" = 'APPROVED';
