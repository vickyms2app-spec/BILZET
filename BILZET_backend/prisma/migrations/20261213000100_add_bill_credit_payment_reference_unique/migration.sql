-- AlterTable
ALTER TABLE "bill_credit_ledgers" ADD COLUMN     "payment_reference" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "bill_credit_ledgers_payment_reference_key" ON "bill_credit_ledgers"("payment_reference");

