/** "₦12,500" or "₦12,500.50", for messages the owner reads. */
export function formatNaira(kobo: number): string {
    return `₦${(kobo / 100).toLocaleString("en-NG", {
        minimumFractionDigits: kobo % 100 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
    })}`;
}
