-- CreateEnum
CREATE TYPE "WatermarkPosition" AS ENUM ('TOP_LEFT', 'TOP_RIGHT', 'BOTTOM_LEFT', 'BOTTOM_RIGHT', 'CENTER');

-- AlterTable
ALTER TABLE "Store" ADD COLUMN     "address" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "contactEmail" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "contactPhone" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "instagramHandle" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "logoPublicId" TEXT,
ADD COLUMN     "storefrontUrl" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "tagline" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "tiktokHandle" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "trustItems" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "watermarkEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "watermarkOpacity" INTEGER NOT NULL DEFAULT 60,
ADD COLUMN     "watermarkPosition" "WatermarkPosition" NOT NULL DEFAULT 'BOTTOM_RIGHT',
ADD COLUMN     "watermarkSize" INTEGER NOT NULL DEFAULT 18,
ADD COLUMN     "whatsappPhone" TEXT;


-- Starting trust strip; the owner edits it on the Settings page.
UPDATE "Store" SET "trustItems" = '[
  {"icon":"TRUCK","title":"Delivery","text":"1 to 3 days (Lagos)","enabled":true},
  {"icon":"SHIELD","title":"Secure","text":"Payment","enabled":true},
  {"icon":"RETURN","title":"Easy","text":"Returns (7 days)","enabled":true}
]'::jsonb WHERE "trustItems" = '[]'::jsonb;

-- DB-only checks (not expressible in Prisma).
ALTER TABLE "Store" ADD CONSTRAINT "Store_whatsapp_e164"
    CHECK ("whatsappPhone" IS NULL OR "whatsappPhone" ~ '^\+[1-9][0-9]{7,14}$');
ALTER TABLE "Store" ADD CONSTRAINT "Store_watermark_in_range"
    CHECK ("watermarkSize" BETWEEN 5 AND 40 AND "watermarkOpacity" BETWEEN 10 AND 100);
ALTER TABLE "Store" ADD CONSTRAINT "Store_trust_items_three"
    CHECK (jsonb_typeof("trustItems") = 'array' AND jsonb_array_length("trustItems") IN (0, 3));
