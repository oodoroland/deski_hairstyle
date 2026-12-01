import { describe, expect, it } from "vitest";
import { normalizeLink } from "./rich-text-toolbar";

describe("normalizeLink", () => {
    it("keeps web and email links, and adds https:// to bare addresses", () => {
        expect(normalizeLink(" https://deski.ng ")).toBe("https://deski.ng");
        expect(normalizeLink("mailto:hi@deski.ng")).toBe("mailto:hi@deski.ng");
        expect(normalizeLink("deski.ng/wigs")).toBe("https://deski.ng/wigs");
    });

    it("refuses other schemes and treats blank as remove", () => {
        expect(normalizeLink("javascript:alert(1)")).toBeNull();
        expect(normalizeLink("data:text/html,x")).toBeNull();
        expect(normalizeLink("   ")).toBeNull();
    });
});
