import { describe, expect, it } from "vitest";
import { normalizePhone } from "./phone.js";

describe("normalizePhone", () => {
    it.each([
        "08031234567",
        "0803 123 4567",
        "0803-123-4567",
        "803 123 4567",
        "2348031234567",
        "+234 803 123 4567",
        " (0803) 123 4567 ",
    ])("reads %j as a Nigerian number", (input) => {
        expect(normalizePhone(input)).toBe("+2348031234567");
    });

    it("keeps other countries when written with +", () => {
        expect(normalizePhone("+44 20 7946 0958")).toBe("+442079460958");
    });

    it.each(["", "0803", "abc", "+0123456789", "080312345678", "+12"])("rejects %j", (input) => {
        expect(normalizePhone(input)).toBeNull();
    });
});
