-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "publishAt" TIMESTAMP(3),
ADD COLUMN     "status" "ProductStatus" NOT NULL DEFAULT 'PUBLISHED',
ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Constraints Prisma cannot express (ADR-017).
ALTER TABLE "Product" ADD CONSTRAINT "Product_tags_at_most_20" CHECK (cardinality("tags") <= 20);
ALTER TABLE "Product" ADD CONSTRAINT "Product_publishAt_only_when_published"
    CHECK ("publishAt" IS NULL OR "status" = 'PUBLISHED');
