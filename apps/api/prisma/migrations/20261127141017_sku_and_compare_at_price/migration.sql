-- Generated SKUs: <initials>-<number>, numbered from one sequence so they never collide
-- with each other. Must stay in step with modules/catalogue/sku.ts.
CREATE SEQUENCE "ProductVariant_sku_seq" START 1;

-- Backfill variants created before SKUs were generated, oldest first.
WITH missing AS (
    SELECT v.id,
           coalesce(nullif(left(regexp_replace(
               initcap(regexp_replace(p.name, '[^A-Za-z]+', ' ', 'g')),
               '[^A-Z]', '', 'g'), 3), ''), 'DH') AS prefix
    FROM "ProductVariant" v
    JOIN "Product" p ON p.id = v."productId"
    WHERE v.sku IS NULL
    ORDER BY v."createdAt", v.id
),
numbered AS (
    SELECT id, prefix, nextval('"ProductVariant_sku_seq"') AS n FROM missing
)
UPDATE "ProductVariant" v
SET sku = numbered.prefix || '-' || lpad(numbered.n::text, greatest(4, length(numbered.n::text)), '0')
FROM numbered
WHERE v.id = numbered.id;

ALTER TABLE "ProductVariant" ALTER COLUMN "sku" SET NOT NULL;

-- "Old price" shown crossed out on the storefront.
ALTER TABLE "ProductVariant" ADD COLUMN "compareAtPriceKobo" INTEGER;
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_compareAtPrice_above_price"
    CHECK ("compareAtPriceKobo" IS NULL OR "compareAtPriceKobo" > "priceKobo");
