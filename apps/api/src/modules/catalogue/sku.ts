import type { Prisma } from "../../generated/prisma/client.js";

const FALLBACK_PREFIX = "DH";
/** An owner-typed SKU can take a generated value; skip ahead instead of failing. */
const MAX_ATTEMPTS = 5;

/**
 * "Deep-Wave Lace Front Wig" becomes "DWL". Letters only, first letter of each word,
 * at most three. Mirrors the backfill in the sku_and_compare_at_price migration.
 */
export function skuPrefix(productName: string): string {
    const initials = productName
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .split(/[^A-Za-z]+/)
        .filter(Boolean)
        .map((word) => word[0]!.toUpperCase())
        .join("")
        .slice(0, 3);
    return initials || FALLBACK_PREFIX;
}

export function formatSku(prefix: string, number: bigint | number): string {
    return `${prefix}-${String(number).padStart(4, "0")}`;
}

/**
 * Next free generated SKU, e.g. "BS-0042". Numbers come from a database
 * sequence, so concurrent calls never get the same one. Must run inside the
 * transaction that inserts the variant.
 */
export async function generateSku(tx: Prisma.TransactionClient, productName: string) {
    const prefix = skuPrefix(productName);
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        const [row] = await tx.$queryRaw<{ n: bigint }[]>`
            SELECT nextval('"ProductVariant_sku_seq"') AS n`;
        const sku = formatSku(prefix, row!.n);
        const taken = await tx.productVariant.findUnique({ where: { sku }, select: { id: true } });
        if (!taken) return sku;
    }
    throw new Error("Could not generate a free SKU.");
}
