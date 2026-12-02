-- Africa Trade search in PostgreSQL, part B3 (supplier company names). ONE
-- statement only (see part B1). Additive; non-blocking; data impact: none.
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Company_search_name_idx" ON "Company" USING gin (to_tsvector('simple'::regconfig, public.search_normalize(coalesce("displayName", ''))));
