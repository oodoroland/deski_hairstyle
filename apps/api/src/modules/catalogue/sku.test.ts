import { describe, expect, it } from "vitest";
import { formatSku, skuPrefix } from "./sku.js";

describe("sku", () => {
    it("uses up to three initials, letters only", () => {
        expect(skuPrefix("Bone Straight")).toBe("BS");
        expect(skuPrefix('bone straight 16"')).toBe("BS");
        expect(skuPrefix("Deep-Wave Lace Front Wig")).toBe("DWL");
        expect(skuPrefix("Écaille clip")).toBe("EC");
        expect(skuPrefix("12345")).toBe("DH");
    });

    it("pads to four digits without truncating larger numbers", () => {
        expect(formatSku("BS", 42)).toBe("BS-0042");
        expect(formatSku("BS", 12345n)).toBe("BS-12345");
    });
});
