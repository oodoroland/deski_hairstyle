-- ADR-021: a product records the options it comes in; variants are unique per product by options.

-- AlterTable
ALTER TABLE "Product" ADD COLUMN "options" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "ProductVariant" ADD COLUMN "optionsKey" TEXT NOT NULL DEFAULT '';

-- Backfill optionsKey: lower-cased name=value pairs, sorted bytewise (COLLATE "C" matches the
-- JavaScript sort in options-key.ts), joined with "|". No options = "".
UPDATE "ProductVariant" v
SET "optionsKey" = COALESCE((
    SELECT string_agg(pair, '|' ORDER BY pair COLLATE "C")
    FROM (
        SELECT lower(o->>'name') || '=' || lower(o->>'value') AS pair
        FROM jsonb_array_elements(v."options") AS o
    ) AS pairs
), '');

-- Backfill Product.options from its variants: option names in the order they first appear on a
-- variant, values in the order of the variants (oldest first).
WITH pairs AS (
    SELECT v."productId", o.val->>'name' AS name, o.val->>'value' AS value,
           o.ord, v."createdAt"
    FROM "ProductVariant" v
    CROSS JOIN LATERAL jsonb_array_elements(v."options") WITH ORDINALITY AS o(val, ord)
), used_values AS (
    SELECT "productId", name, value, MIN(ord) AS ord, MIN("createdAt") AS first_seen
    FROM pairs
    GROUP BY "productId", name, value
), names AS (
    SELECT "productId", name, MIN(ord) AS ord,
           jsonb_agg(value ORDER BY first_seen, value) AS vals
    FROM used_values
    GROUP BY "productId", name
)
UPDATE "Product" p
SET "options" = defs.options
FROM (
    SELECT "productId", jsonb_agg(jsonb_build_object('name', name, 'values', vals) ORDER BY ord, name) AS options
    FROM names
    GROUP BY "productId"
) AS defs
WHERE p."id" = defs."productId";

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_productId_optionsKey_key" ON "ProductVariant"("productId", "optionsKey");

-- DB-only checks (not expressible in Prisma).
ALTER TABLE "Product" ADD CONSTRAINT "Product_options_array"
    CHECK (jsonb_typeof("options") = 'array' AND jsonb_array_length("options") <= 5);
