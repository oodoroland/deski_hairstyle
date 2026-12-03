import { formatNaira } from "@/lib/money";

/** "₦85,000", or "From ₦65,000" when versions cost different amounts. */
export function priceLabel(price: { minKobo: number; maxKobo: number } | null): string | null {
    if (!price) return null;
    const lowest = formatNaira(price.minKobo);
    return price.maxKobo > price.minKobo ? `From ${lowest}` : lowest;
}
