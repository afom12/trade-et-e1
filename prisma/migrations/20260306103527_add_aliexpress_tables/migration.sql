-- CreateTable
CREATE TABLE "ae_payments" (
    "id" SERIAL NOT NULL,
    "userId" TEXT,
    "product_id" VARCHAR(256) NOT NULL,
    "sku_attr" VARCHAR(256) NOT NULL,
    "product_count" INTEGER NOT NULL,
    "stripe_payment_id" VARCHAR(256) NOT NULL,
    "stripe_payment_currency" VARCHAR(256),
    "stripe_price" DECIMAL NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ae_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ae_access_token" (
    "id" SERIAL NOT NULL,
    "user_id" VARCHAR(256) NOT NULL,
    "refresh_token_valid_time" VARCHAR(256) NOT NULL,
    "access_token" VARCHAR(256) NOT NULL,
    "refresh_token" VARCHAR(256) NOT NULL,
    "havana_id" VARCHAR(256) NOT NULL,
    "refresh_expires_in" VARCHAR(256) NOT NULL,
    "expires_in" VARCHAR(256) NOT NULL,
    "expire_time" VARCHAR(256) NOT NULL,
    "code" VARCHAR(256) NOT NULL,

    CONSTRAINT "ae_access_token_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ae_orders" (
    "id" SERIAL NOT NULL,
    "user_id" TEXT,
    "order_id" VARCHAR(256) NOT NULL,

    CONSTRAINT "ae_orders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ae_payments_userId_idx" ON "ae_payments"("userId");

-- CreateIndex
CREATE INDEX "ae_access_token_user_id_idx" ON "ae_access_token"("user_id");

-- CreateIndex
CREATE INDEX "ae_orders_user_id_idx" ON "ae_orders"("user_id");

-- AddForeignKey
ALTER TABLE "ae_payments" ADD CONSTRAINT "ae_payments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ae_access_token" ADD CONSTRAINT "ae_access_token_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ae_orders" ADD CONSTRAINT "ae_orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
