-- CreateTable
CREATE TABLE "saved_products" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "b2bProductId" TEXT,
    "localProductId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_products_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "saved_products_userId_idx" ON "saved_products"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "saved_products_userId_b2bProductId_key" ON "saved_products"("userId", "b2bProductId");

-- CreateIndex
CREATE UNIQUE INDEX "saved_products_userId_localProductId_key" ON "saved_products"("userId", "localProductId");

-- AddForeignKey
ALTER TABLE "saved_products" ADD CONSTRAINT "saved_products_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_products" ADD CONSTRAINT "saved_products_b2bProductId_fkey" FOREIGN KEY ("b2bProductId") REFERENCES "b2b_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_products" ADD CONSTRAINT "saved_products_localProductId_fkey" FOREIGN KEY ("localProductId") REFERENCES "local_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
