import { describe, expect, it } from "vitest";
import { formatDateTime } from "./format-date";

describe("formatDateTime", () => {
    it("uses a 12-hour clock", () => {
        const afternoon = new Date(2026, 11, 1, 16, 2).toISOString();
        const morning = new Date(2026, 11, 1, 9, 5).toISOString();
        expect(formatDateTime(afternoon)).toMatch(/^1 Dec 2026,? 4:02\s?pm$/i);
        expect(formatDateTime(morning)).toMatch(/9:05\s?am$/i);
    });
});
