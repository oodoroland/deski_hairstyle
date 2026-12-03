/**
 * Phone numbers as people type them, stored as E.164 so one person is one
 * customer however the number was written. Nigerian local numbers are the
 * default: "0803 123 4567", "803 123 4567", "2348031234567" and
 * "+234 803 123 4567" are all +2348031234567. Other countries need the "+".
 */
const NIGERIA = "234";

export function normalizePhone(input: string): string | null {
    const trimmed = input.trim();
    const digits = trimmed.replace(/[\s().-]/g, "");
    if (!/^\+?\d+$/.test(digits)) return null;

    let e164: string;
    if (digits.startsWith("+")) e164 = digits;
    else if (digits.startsWith(NIGERIA) && digits.length === 13) e164 = `+${digits}`;
    else if (digits.startsWith("0") && digits.length === 11) e164 = `+${NIGERIA}${digits.slice(1)}`;
    else if (digits.length === 10 && !digits.startsWith("0")) e164 = `+${NIGERIA}${digits}`;
    else return null;

    // Same rule as the database check Customer_phone_e164.
    return /^\+[1-9]\d{7,14}$/.test(e164) ? e164 : null;
}

export const PHONE_MESSAGE = "Enter a phone number like 0803 123 4567 or +234 803 123 4567.";
