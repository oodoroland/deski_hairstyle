-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "features" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "ProductVariant" ADD COLUMN     "costPriceKobo" INTEGER;

-- Constraints Prisma cannot express (ADR-017).
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_costPriceKobo_positive"
    CHECK ("costPriceKobo" IS NULL OR "costPriceKobo" > 0);
ALTER TABLE "Product" ADD CONSTRAINT "Product_features_at_most_10"
    CHECK (cardinality("features") <= 10);
