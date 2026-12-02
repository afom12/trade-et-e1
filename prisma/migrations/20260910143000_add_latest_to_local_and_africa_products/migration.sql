-- Additive flags allowing Local and Africa products to be selected explicitly
-- for the cross-marketplace Latest Products section.
ALTER TABLE "local_products" ADD COLUMN "showInLatest" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "africa_products" ADD COLUMN "showInLatest" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "local_products_showInLatest_status_idx"
ON "local_products"("showInLatest", "status");

CREATE INDEX "africa_products_showInLatest_status_idx"
ON "africa_products"("showInLatest", "status");
