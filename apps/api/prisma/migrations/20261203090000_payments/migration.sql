-- CreateEnum
CREATE TYPE "OrderPaymentStatus" AS ENUM ('UNPAID', 'PARTIALLY_PAID', 'PAID');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'BANK_TRANSFER', 'POS');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'VOIDED');

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "paidKobo" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "paymentStatus" "OrderPaymentStatus" NOT NULL DEFAULT 'UNPAID';

-- CreateTable
CREATE TABLE "Payment" (
    "id" UUID NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "status" "PaymentStatus" NOT NULL,
    "amountKobo" INTEGER NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "confirmedAt" TIMESTAMP(3),
    "voidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "orderId" UUID NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Payment_orderId_createdAt_idx" ON "Payment"("orderId", "createdAt");

-- CreateIndex
CREATE INDEX "Payment_status_createdAt_idx" ON "Payment"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Order_paymentStatus_createdAt_idx" ON "Order"("paymentStatus", "createdAt");

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Orders with nothing to pay (a full discount) are already paid.
UPDATE "Order" SET "paymentStatus" = 'PAID' WHERE "totalKobo" = 0;

-- DB-only checks (not expressible in Prisma).
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_amount_positive" CHECK ("amountKobo" > 0);
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_status_dates"
    CHECK (
        ("status" = 'VOIDED') = ("voidedAt" IS NOT NULL)
        AND ("status" <> 'PENDING' OR "confirmedAt" IS NULL)
        AND ("status" <> 'CONFIRMED' OR "confirmedAt" IS NOT NULL)
    );
ALTER TABLE "Order" ADD CONSTRAINT "Order_paid_within_total"
    CHECK ("paidKobo" >= 0 AND "paidKobo" <= "totalKobo");
ALTER TABLE "Order" ADD CONSTRAINT "Order_payment_status_matches"
    CHECK ("paymentStatus" = CASE
        WHEN "paidKobo" = "totalKobo" THEN 'PAID'::"OrderPaymentStatus"
        WHEN "paidKobo" = 0 THEN 'UNPAID'::"OrderPaymentStatus"
        ELSE 'PARTIALLY_PAID'::"OrderPaymentStatus"
    END);
