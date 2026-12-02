-- Fast case-insensitive substring search for marketplace query fields.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX "b2b_products_productName_trgm_idx"
ON "b2b_products" USING GIN ("productName" gin_trgm_ops);

CREATE INDEX "b2b_products_quality_trgm_idx"
ON "b2b_products" USING GIN ("quality" gin_trgm_ops);

CREATE INDEX "local_products_title_trgm_idx"
ON "local_products" USING GIN ("title" gin_trgm_ops);

CREATE INDEX "local_products_brand_trgm_idx"
ON "local_products" USING GIN ("brand" gin_trgm_ops);

CREATE INDEX "local_products_description_trgm_idx"
ON "local_products" USING GIN ("description" gin_trgm_ops);

CREATE INDEX "africa_products_title_trgm_idx"
ON "africa_products" USING GIN ("title" gin_trgm_ops);

CREATE INDEX "africa_products_seller_trgm_idx"
ON "africa_products" USING GIN ("seller" gin_trgm_ops);

-- Match the public feed filters and newest-first ordering.
CREATE INDEX "local_products_status_createdAt_id_idx"
ON "local_products" ("status", "createdAt" DESC, "id" DESC);

CREATE INDEX "local_products_category_status_createdAt_id_idx"
ON "local_products" ("category", "status", "createdAt" DESC, "id" DESC);

CREATE INDEX "africa_products_status_createdAt_id_idx"
ON "africa_products" ("status", "createdAt" DESC, "id" DESC);

CREATE INDEX "africa_products_category_status_createdAt_id_idx"
ON "africa_products" ("category", "status", "createdAt" DESC, "id" DESC);

CREATE INDEX "b2b_products_status_createdAt_id_idx"
ON "b2b_products" ("status", "createdAt" DESC, "id" DESC);
