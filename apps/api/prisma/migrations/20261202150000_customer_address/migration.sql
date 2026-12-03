-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "address" TEXT NOT NULL DEFAULT '';


-- Each customer's latest delivery address so far.
UPDATE "Customer" c
SET "address" = latest."deliveryAddress"
FROM (
    SELECT DISTINCT ON ("customerId") "customerId", "deliveryAddress"
    FROM "Order"
    WHERE "deliveryMethod" = 'DELIVERY' AND "deliveryAddress" <> ''
    ORDER BY "customerId", "createdAt" DESC
) AS latest
WHERE c."id" = latest."customerId";
