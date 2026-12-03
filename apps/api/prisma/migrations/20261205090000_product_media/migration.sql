-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM ('IMAGE', 'VIDEO');

-- CreateEnum
CREATE TYPE "MediaStatus" AS ENUM ('PROCESSING', 'READY');

-- CreateTable
CREATE TABLE "ProductMedia" (
    "id" UUID NOT NULL,
    "kind" "MediaKind" NOT NULL,
    "status" "MediaStatus" NOT NULL,
    "publicId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "label" TEXT NOT NULL DEFAULT '',
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "bytes" INTEGER NOT NULL,
    "durationSec" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "productId" UUID NOT NULL,

    CONSTRAINT "ProductMedia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProductMedia_publicId_key" ON "ProductMedia"("publicId");

-- One item per slot, checked at commit so a reorder can swap positions in one transaction.
ALTER TABLE "ProductMedia" ADD CONSTRAINT "ProductMedia_productId_position_key"
    UNIQUE ("productId", "position") DEFERRABLE INITIALLY DEFERRED;

-- AddForeignKey
ALTER TABLE "ProductMedia" ADD CONSTRAINT "ProductMedia_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- DB-only checks (not expressible in Prisma).
ALTER TABLE "ProductMedia" ADD CONSTRAINT "ProductMedia_at_most_five"
    CHECK ("position" BETWEEN 0 AND 4);
ALTER TABLE "ProductMedia" ADD CONSTRAINT "ProductMedia_video_length"
    CHECK (("kind" = 'VIDEO') = ("durationSec" IS NOT NULL) AND ("durationSec" IS NULL OR "durationSec" <= 60.5));
ALTER TABLE "ProductMedia" ADD CONSTRAINT "ProductMedia_label_length"
    CHECK (char_length("label") <= 40);
ALTER TABLE "ProductMedia" ADD CONSTRAINT "ProductMedia_sizes_positive"
    CHECK ("width" > 0 AND "height" > 0 AND "bytes" > 0);
