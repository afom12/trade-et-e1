CREATE TABLE "api_rate_limit_buckets" (
    "id" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "api_rate_limit_buckets_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "api_rate_limit_buckets_keyHash_windowStart_key"
ON "api_rate_limit_buckets"("keyHash", "windowStart");

CREATE INDEX "api_rate_limit_buckets_expiresAt_idx"
ON "api_rate_limit_buckets"("expiresAt");
