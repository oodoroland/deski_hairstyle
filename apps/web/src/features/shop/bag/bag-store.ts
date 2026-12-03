import { z } from "zod";
import { createLocalStore } from "../local-store";

/**
 * The shopper's bag, kept in this browser only (no account needed). It holds
 * version ids and quantities; names and prices are always fetched fresh, so a
 * price change or a product taken down shows up in the bag.
 */
export const MAX_LINES = 20;
export const MAX_QUANTITY = 10;

const bagSchema = z
    .array(z.object({ variantId: z.uuid(), quantity: z.int().min(1).max(MAX_QUANTITY) }))
    .max(MAX_LINES);
export type BagLine = z.infer<typeof bagSchema>[number];

const EMPTY: BagLine[] = [];
const store = createLocalStore("deski.bag", bagSchema, EMPTY);
const snapshot = store.read;
const save = store.save;

export function useBag(): BagLine[] {
    return store.useValue();
}

/** Adds one, or one more of a version already in the bag. False when the bag is full. */
export function addToBag(variantId: string): boolean {
    const lines = snapshot();
    const line = lines.find((l) => l.variantId === variantId);
    if (line) {
        setQuantity(variantId, line.quantity + 1);
        return true;
    }
    if (lines.length >= MAX_LINES) return false;
    save([...lines, { variantId, quantity: 1 }]);
    return true;
}

export function setQuantity(variantId: string, quantity: number) {
    const clamped = Math.min(Math.max(Math.trunc(quantity), 1), MAX_QUANTITY);
    save(snapshot().map((l) => (l.variantId === variantId ? { ...l, quantity: clamped } : l)));
}

export function removeFromBag(variantId: string) {
    save(snapshot().filter((l) => l.variantId !== variantId));
}

export function clearBag() {
    save([]);
}
