import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShopProvider, useShop } from "../shop-context";
import type { Shop, StyleCard } from "../shop-schemas";
import { SavedSheet } from "./saved-sheet";

const shop: Shop = {
    name: "Deski Hairstyle",
    tagline: "",
    whatsappPhone: "+2348030000000",
    contactPhone: "",
    instagramHandle: "",
    tiktokHandle: "",
    logoUrl: null,
    trustItems: [],
    categories: [],
    looks: [],
    styleCount: 2,
};

const bob: StyleCard = {
    slug: "short-bob",
    name: "Short Bob",
    price: { minKobo: 8_500_000, maxKobo: 8_500_000 },
    compareAtKobo: null,
    inStock: true,
    hasVideo: false,
    lengths: ["12\""],
    isNew: false,
    imageUrl: null,
};

function OpenSaved() {
    const { openSaved } = useShop();
    return (
        <button type="button" onClick={openSaved}>
            Open saved
        </button>
    );
}

function renderSheet() {
    render(
        <ShopProvider shop={shop}>
            <OpenSaved />
            <SavedSheet />
        </ShopProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open saved" }));
    return screen.getByRole("dialog", { name: /Saved styles/ });
}

afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
});

describe("SavedSheet", () => {
    it("shows saved styles with today's price, notes the gone ones, and asks about the rest", async () => {
        localStorage.setItem(
            "deski.saved",
            JSON.stringify([
                { slug: "short-bob", name: "Short Bob", imageUrl: null },
                { slug: "old-wave", name: "Old Wave", imageUrl: null },
            ]),
        );
        const fetchMock = vi.fn(async (_url: string) => Response.json({ styles: [bob] }));
        vi.stubGlobal("fetch", fetchMock);

        const sheet = renderSheet();
        expect(sheet).toHaveTextContent("(2)");
        await waitFor(() => expect(sheet).toHaveTextContent("₦85,000"));
        expect(String(fetchMock.mock.calls[0]![0])).toContain("/styles?slugs=old-wave,short-bob");

        expect(within(sheet).getByRole("link", { name: /Short Bob/ })).toHaveAttribute(
            "href",
            "/styles/short-bob",
        );
        expect(sheet).toHaveTextContent("No longer available");
        expect(within(sheet).queryByRole("link", { name: /Old Wave/ })).toBeNull();

        const ask = within(sheet).getByRole("link", { name: /Ask us on WhatsApp/ });
        const text = decodeURIComponent(ask.getAttribute("href")!.split("text=")[1]!);
        expect(text).toContain("Short Bob");
        expect(text).not.toContain("Old Wave");

        fireEvent.click(within(sheet).getByRole("button", { name: "Remove Old Wave from saved" }));
        expect(sheet).not.toHaveTextContent("Old Wave");
    });

    it("invites browsing when nothing is saved", () => {
        const sheet = renderSheet();
        expect(sheet).toHaveTextContent("No saved styles yet");
        expect(within(sheet).getByRole("link", { name: "Browse styles" })).toHaveAttribute(
            "href",
            "/styles",
        );
    });
});
