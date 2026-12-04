-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED');

-- CreateEnum
CREATE TYPE "ReviewSource" AS ENUM ('OWNER', 'BUYER');

-- CreateTable
CREATE TABLE "Review" (
    "id" UUID NOT NULL,
    "status" "ReviewStatus" NOT NULL,
    "source" "ReviewSource" NOT NULL,
    "name" TEXT NOT NULL,
    "quote" TEXT NOT NULL,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "productId" UUID,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewMedia" (
    "id" UUID NOT NULL,
    "kind" "MediaKind" NOT NULL,
    "status" "MediaStatus" NOT NULL,
    "publicId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "bytes" INTEGER NOT NULL,
    "durationSec" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewId" UUID NOT NULL,

    CONSTRAINT "ReviewMedia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Review_status_approvedAt_idx" ON "Review"("status", "approvedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewMedia_publicId_key" ON "ReviewMedia"("publicId");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewMedia_reviewId_position_key" ON "ReviewMedia"("reviewId", "position");

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewMedia" ADD CONSTRAINT "ReviewMedia_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Rules the API also checks (ADR-027).
ALTER TABLE "Review" ADD CONSTRAINT "Review_name_length" CHECK (char_length("name") BETWEEN 1 AND 40);
ALTER TABLE "Review" ADD CONSTRAINT "Review_quote_length" CHECK (char_length("quote") BETWEEN 1 AND 200);
ALTER TABLE "Review" ADD CONSTRAINT "Review_approved_has_time" CHECK (("status" = 'APPROVED') = ("approvedAt" IS NOT NULL));
ALTER TABLE "ReviewMedia" ADD CONSTRAINT "ReviewMedia_position_range" CHECK ("position" BETWEEN 0 AND 2);
ALTER TABLE "ReviewMedia" ADD CONSTRAINT "ReviewMedia_video_length" CHECK ("kind" <> 'VIDEO' OR "durationSec" <= 60.5);
