-- Africa Trade search in PostgreSQL, part A: extensions and normalisation functions.
-- Additive only: no tables, columns or rows are created, changed or removed.
-- Data impact: none. Lock impact: catalogue-only (milliseconds).
-- See docs/architecture/africa-search-postgres.md.

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- unaccent() is STABLE; pinning the dictionary makes it safe to use in indexes.
CREATE OR REPLACE FUNCTION public.search_unaccent(input text)
RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, input) $$;

-- SQL twin of normalizeText() in features/africa-trade/lib/fuzzy.ts. Keep the
-- two identical (checked by integration/africa-search-parity.test.ts):
--   accents off, lower case, "&" -> " and ", keep a-z 0-9 and Ge'ez letters
--   (Ethiopic punctuation U+1360-1368 becomes a space), split a number from a
--   known unit ("100hp" -> "100 hp"), trim.
--
-- PL/pgSQL rather than SQL on purpose: a SQL function is inlined, which hides its
-- real cost (unaccent + two regexes) from the planner; it then chose sequential
-- scans that normalise every row (measured 676 ms at 200k listings). COST 500
-- makes the planner prefer the search indexes. The output is unchanged.
CREATE OR REPLACE FUNCTION public.search_normalize(input text)
RETURNS text
LANGUAGE plpgsql IMMUTABLE STRICT PARALLEL SAFE COST 500
AS $$
BEGIN
  RETURN btrim(regexp_replace(
    regexp_replace(
      replace(lower(public.search_unaccent(input)), '&', ' and '),
      '[^a-z0-9\u1200-\u135F\u1369-\u137F\u1380-\u139F\u2D80-\u2DDF\uAB00-\uAB2F]+', ' ', 'g'),
    '([0-9])(kgs?|g|mt|t|tons?|tonnes?|hp|kw|kva|kwh|w|v|l|ltrs?|ml|cm|mm|m|lbs?|oz|ft|pcs|pc)(?![a-z])',
    '\1 \2', 'g'));
END
$$;
