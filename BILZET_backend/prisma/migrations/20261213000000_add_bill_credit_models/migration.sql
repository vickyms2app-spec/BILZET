-- CreateTable
CREATE TABLE "bill_credit_balances" (
    "id" TEXT NOT NULL,
    "business_id" TEXT,
    "user_id" TEXT,
    "included_credits" INTEGER NOT NULL DEFAULT 100,
    "included_used" INTEGER NOT NULL DEFAULT 0,
    "purchased_credits" INTEGER NOT NULL DEFAULT 0,
    "purchased_used" INTEGER NOT NULL DEFAULT 0,
    "cycle_start_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cycle_end_date" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bill_credit_balances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_credit_ledgers" (
    "id" TEXT NOT NULL,
    "business_id" TEXT,
    "user_id" TEXT,
    "type" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "balance_after" INTEGER NOT NULL,
    "reference_id" TEXT,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bill_credit_ledgers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bill_credit_balances_business_id_key" ON "bill_credit_balances"("business_id");

-- CreateIndex
CREATE INDEX "bill_credit_balances_user_id_idx" ON "bill_credit_balances"("user_id");

-- CreateIndex
CREATE INDEX "bill_credit_ledgers_business_id_idx" ON "bill_credit_ledgers"("business_id");

-- CreateIndex
CREATE INDEX "bill_credit_ledgers_user_id_idx" ON "bill_credit_ledgers"("user_id");

-- CreateIndex
CREATE INDEX "bill_credit_ledgers_reference_id_idx" ON "bill_credit_ledgers"("reference_id");

-- AddForeignKey
ALTER TABLE "bill_credit_balances" ADD CONSTRAINT "bill_credit_balances_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_credit_balances" ADD CONSTRAINT "bill_credit_balances_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_credit_ledgers" ADD CONSTRAINT "bill_credit_ledgers_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_credit_ledgers" ADD CONSTRAINT "bill_credit_ledgers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

