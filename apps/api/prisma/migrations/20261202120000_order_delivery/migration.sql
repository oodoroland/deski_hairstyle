-- CreateEnum
CREATE TYPE "DeliveryMethod" AS ENUM ('PICKUP', 'DELIVERY');

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "deliveryAddress" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "deliveryMethod" "DeliveryMethod" NOT NULL DEFAULT 'PICKUP';

-- Orders recorded before this change that charged delivery were deliveries.
UPDATE "Order" SET "deliveryMethod" = 'DELIVERY' WHERE "deliveryFeeKobo" > 0;

-- DB-only checks (not expressible in Prisma): pickup orders have no address and no delivery fee.
ALTER TABLE "Order" ADD CONSTRAINT "Order_delivery_details_match_method"
    CHECK ("deliveryMethod" = 'DELIVERY' OR ("deliveryAddress" = '' AND "deliveryFeeKobo" = 0));
