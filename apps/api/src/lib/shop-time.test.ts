import { describe, expect, it } from "vitest";
import { shopDayStart, shopMonthStart } from "./shop-time.js";

describe("shop time (Lagos, UTC+1)", () => {
    it("starts the day at Lagos midnight", () => {
        expect(shopDayStart(new Date("2026-12-03T10:00:00Z")).toISOString()).toBe(
            "2026-12-02T23:00:00.000Z",
        );
    });

    it("11:30pm UTC is already the next day in Lagos", () => {
        expect(shopDayStart(new Date("2026-12-03T23:30:00Z")).toISOString()).toBe(
            "2026-12-03T23:00:00.000Z",
        );
    });

    it("starts the month at Lagos midnight on the 1st, across a year end", () => {
        expect(shopMonthStart(new Date("2026-12-31T23:30:00Z")).toISOString()).toBe(
            "2026-12-31T23:00:00.000Z",
        );
        expect(shopMonthStart(new Date("2026-12-15T12:00:00Z")).toISOString()).toBe(
            "2026-11-30T23:00:00.000Z",
        );
    });
});
