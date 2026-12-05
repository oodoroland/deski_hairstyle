/** A length as the owner typed it, in inches: 16", 16 in, 16 inch, 16. */
const INCHES = /^\s*(\d+(?:\.\d+)?)\s*(?:"|''|in|inch|inches)?\s*$/i;

/**
 * A card's lengths in a few words: "16 inches", "10 to 24 inches". Lengths
 * that are not plain inches are counted ("3 lengths") or, alone, shown as
 * typed. Null without any, and the card shows nothing.
 */
export function lengthLabel(lengths: string[]): string | null {
    if (!lengths.length) return null;
    const inches = lengths.map((value) => INCHES.exec(value)?.[1]);
    if (inches.every((value) => value !== undefined)) {
        const numbers = inches.map(Number);
        const low = Math.min(...numbers);
        const high = Math.max(...numbers);
        return low === high ? `${low} inches` : `${low} to ${high} inches`;
    }
    return lengths.length === 1 ? lengths[0]! : `${lengths.length} lengths`;
}
