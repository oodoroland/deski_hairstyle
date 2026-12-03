import { z } from "zod";
import { createLocalStore } from "./local-store";

/**
 * Styles the shopper saved for later, kept in this browser only (no account
 * needed). Name and photo are kept so the list shows without a request;
 * opening a style fetches its current price and stock.
 */
export const MAX_SAVED = 50;

const savedSchema = z
    .array(
        z.object({
            slug: z.string().max(200),
            name: z.string().max(200),
            imageUrl: z.url().nullable(),
        }),
    )
    .max(MAX_SAVED);
export type SavedStyle = z.infer<typeof savedSchema>[number];

const EMPTY: SavedStyle[] = [];
const store = createLocalStore("deski.saved", savedSchema, EMPTY);

export function useSaved(): SavedStyle[] {
    return store.useValue();
}

/** Saves it at the top, or removes it if already saved. Past the limit the oldest drops. */
export function toggleSaved(style: SavedStyle) {
    const saved = store.read();
    if (saved.some((s) => s.slug === style.slug)) {
        store.save(saved.filter((s) => s.slug !== style.slug));
        return;
    }
    store.save([style, ...saved].slice(0, MAX_SAVED));
}

export function removeSaved(slug: string) {
    store.save(store.read().filter((s) => s.slug !== slug));
}
