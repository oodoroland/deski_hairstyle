import { describe, expect, it } from "vitest";
import { orderMessage, questionMessage, savedMessage, whatsAppLink } from "./order-message";

describe("orderMessage", () => {
    it("lists each item with its link, then the total", () => {
        const text = orderMessage("Deski Hairstyle", [
            {
                name: "Signature Body Wave",
                label: 'Length: 24"',
                quantity: 2,
                priceKobo: 8_500_000,
                url: "https://deski.ng/styles/signature-body-wave",
            },
            {
                name: "Edge Control",
                label: "Standard",
                quantity: 1,
                priceKobo: 450_050,
                url: "https://deski.ng/styles/edge-control",
            },
        ]);
        expect(text).toBe(
            [
                "Hi Deski Hairstyle, I'd like to order:",
                '2 x Signature Body Wave, Length: 24" (₦170,000)\nhttps://deski.ng/styles/signature-body-wave',
                "1 x Edge Control (₦4,500.50)\nhttps://deski.ng/styles/edge-control",
                "Total: ₦174,500.50",
            ].join("\n\n"),
        );
    });
});

describe("savedMessage", () => {
    it("lists each saved style with its link, then asks for help", () => {
        expect(
            savedMessage("Deski", [
                { name: "Bob", url: "https://shop.test/styles/bob" },
                { name: "Wave", url: "https://shop.test/styles/wave" },
            ]),
        ).toBe(
            "Hi Deski, I'm interested in these styles:\n\nBob\nhttps://shop.test/styles/bob\n\nWave\nhttps://shop.test/styles/wave\n\nCan you help me choose?",
        );
    });
});

describe("whatsAppLink", () => {
    it("drops the plus and encodes the text", () => {
        expect(
            whatsAppLink("+2348031234567", questionMessage("Bob & Fringe", "https://x.ng/a")),
        ).toBe(
            "https://wa.me/2348031234567?text=Hi%2C%20I%20have%20a%20question%20about%20Bob%20%26%20Fringe.%0Ahttps%3A%2F%2Fx.ng%2Fa",
        );
    });
});
