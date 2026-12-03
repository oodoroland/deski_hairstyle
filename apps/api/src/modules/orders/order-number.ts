import type { Prisma } from "../../generated/prisma/client.js";

const PREFIX = "DH";

export function formatOrderNumber(n: bigint | number): string {
    return `${PREFIX}-${String(n).padStart(4, "0")}`;
}

/**
 * Next order number, e.g. "DH-0042". From a database sequence, so concurrent
 * orders never share one; a rolled-back order leaves a gap, which is fine.
 */
export async function nextOrderNumber(tx: Prisma.TransactionClient): Promise<string> {
    const [row] = await tx.$queryRaw<{ n: bigint }[]>`SELECT nextval('"Order_number_seq"') AS n`;
    return formatOrderNumber(row!.n);
}
