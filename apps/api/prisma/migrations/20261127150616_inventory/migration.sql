-- CreateEnum
CREATE TYPE "InventoryReason" AS ENUM ('RESTOCK', 'ADJUSTMENT');

-- AlterTable
ALTER TABLE "ProductVariant" ADD COLUMN     "onHand" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "InventoryMovement" (
    "id" UUID NOT NULL,
    "delta" INTEGER NOT NULL,
    "reason" "InventoryReason" NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "onHandAfter" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "variantId" UUID NOT NULL,

    CONSTRAINT "InventoryMovement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InventoryMovement_variantId_createdAt_idx" ON "InventoryMovement"("variantId", "createdAt");

-- AddForeignKey
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Constraints Prisma cannot express (ADR-017).
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_onHand_not_negative" CHECK ("onHand" >= 0);
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_delta_not_zero" CHECK ("delta" <> 0);
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_onHandAfter_not_negative" CHECK ("onHandAfter" >= 0);
