/**
 * Prices travel as integer kobo (ADR-017). Conversion is done on strings so no
 * floating-point rounding ever touches money.
 */
const NAIRA = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
});

/** Whole naira show no decimals; otherwise two kobo digits: 2500050 becomes "₦25,000.50". */
export function formatNaira(kobo: number): string {
    const fixed = NAIRA.format(Math.trunc(kobo / 100));
    const remainder = Math.abs(kobo % 100);
    return remainder === 0 ? fixed : `${fixed}.${String(remainder).padStart(2, "0")}`;
}

/** Naira as typed by a person ("25,000", "₦1,500.50") to kobo, or null if not a valid amount. */
export function parseNairaToKobo(input: string): number | null {
    const cleaned = input.replace(/[₦,\s]/g, "");
    const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(cleaned);
    if (!match) return null;
    const naira = Number(match[1]);
    const kobo = Number((match[2] ?? "").padEnd(2, "0"));
    return naira * 100 + kobo;
}

/** Kobo to the plain string a price input should show when editing ("25000.5" never). */
export function koboToInput(kobo: number): string {
    const naira = Math.trunc(kobo / 100);
    const remainder = kobo % 100;
    return remainder === 0 ? String(naira) : `${naira}.${String(remainder).padStart(2, "0")}`;
}
