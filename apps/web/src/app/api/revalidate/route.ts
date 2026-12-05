import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { SHOP_CACHE_TAG } from "@/features/shop/shop-cache-tag";
import { serverEnv } from "@/lib/server-env";

/** Hashed first, so the comparison takes the same time whatever the length. */
function isSecret(given: string, secret: string): boolean {
    const digest = (value: string) => createHash("sha256").update(value).digest();
    return timingSafeEqual(digest(given), digest(secret));
}

/**
 * Called by the API after the owner changes anything the shop shows. Drops
 * the shop's cached data outright (`expire: 0`), so the next page anyone
 * opens is built from fresh data, not served once more from the old copy.
 */
export async function POST(request: Request) {
    const secret = serverEnv.REVALIDATE_SECRET;
    if (!secret) return new Response(null, { status: 404 });
    const given = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
    if (!isSecret(given, secret)) return new Response(null, { status: 401 });
    revalidateTag(SHOP_CACHE_TAG, { expire: 0 });
    return Response.json({ revalidated: true });
}
