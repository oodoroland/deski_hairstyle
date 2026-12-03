import { attachMedia, setMediaLabel } from "./media-api";
import type { PendingMedia } from "./pending-media-picker";

/**
 * After a new product is saved: attach its uploads in the order chosen, with
 * their labels. One at a time, so the order holds. Returns how many failed;
 * the product is saved either way and the rest can be added on the Media step.
 */
export async function attachPendingMedia(
    productId: string,
    media: PendingMedia[],
): Promise<number> {
    let failed = 0;
    for (const item of media) {
        try {
            const { media: saved } = await attachMedia(productId, item.kind, item.upload);
            const added = saved.at(-1);
            if (item.label && added) await setMediaLabel(productId, added.id, item.label);
        } catch {
            failed += 1;
        }
    }
    return failed;
}
