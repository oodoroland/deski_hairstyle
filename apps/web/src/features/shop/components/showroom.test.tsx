import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSyncExternalStore } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShopProvider } from "../shop-context";
import type { Shop, Style, StyleCard } from "../shop-schemas";
import { Showroom } from "./showroom";

/**
 * Next updates usePathname and useSearchParams when the page calls
 * history.replaceState; this stand-in does the same from the jsdom location.
 */
vi.mock("next/navigation", () => {
    const listeners = new Set<() => void>();
    const replace = window.history.replaceState.bind(window.history);
    window.history.replaceState = (...args: Parameters<History["replaceState"]>) => {
        replace(...args);
        listeners.forEach((listener) => listener());
    };
    const subscribe = (listener: () => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
    };
    const params = new Map<string, URLSearchParams>();
    return {
        useRouter: () => ({ back: vi.fn(), push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
        usePathname: () => useSyncExternalStore(subscribe, () => window.location.pathname),
        useSearchParams: () => {
            const search = useSyncExternalStore(subscribe, () => window.location.search);
            if (!params.has(search)) params.set(search, new URLSearchParams(search));
            return params.get(search)!;
        },
    };
});

const shop: Shop = {
    name: "Deski Hairstyle",
    tagline: "",
    whatsappPhone: null,
    contactPhone: "",
    instagramHandle: "",
    tiktokHandle: "",
    logoUrl: null,
    trustItems: [],
    categories: [{ name: "Bob", slug: "bob", imageUrl: null }],
    looks: [],
    styleCount: 4,
};

const card = (slug: string, name: string): StyleCard => ({
    slug,
    name,
    price: { minKobo: 8_500_000, maxKobo: 8_500_000 },
    compareAtKobo: null,
    inStock: true,
    hasVideo: false,
    lengths: [],
    isNew: false,
    imageUrl: `https://res.cloudinary.com/demo/${slug}.jpg`,
});

const style = (slug: string, name: string): Style => ({
    slug,
    name,
    description: "",
    features: [],
    category: null,
    options: [],
    variants: [
        {
            id: `00000000-0000-4000-8000-${slug.length.toString().padStart(12, "0")}`,
            options: [],
            priceKobo: 8_500_000,
            compareAtPriceKobo: null,
            isDefault: true,
            inStock: true,
        },
    ],
    price: { minKobo: 8_500_000, maxKobo: 8_500_000 },
    media: [],
    previewImageUrl: null,
    reviews: [],
});

const cards = [card("body-wave", "Body Wave"), card("kinky", "Kinky"), card("deep", "Deep")];
const bobs = [card("short-bob", "Short Bob")];

function answer(body: unknown) {
    return Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
}

beforeEach(() => {
    window.history.replaceState(null, "", "/styles/body-wave");
    vi.stubGlobal(
        "IntersectionObserver",
        class {
            observe() {}
            disconnect() {}
        },
    );
    vi.stubGlobal("matchMedia", (media: string) => ({
        matches: false,
        media,
        addEventListener() {},
        removeEventListener() {},
    }));
    // jsdom does no layout or scrolling.
    Element.prototype.scrollTo = () => {};
    Element.prototype.scrollIntoView = () => {};
    vi.stubGlobal(
        "fetch",
        vi.fn((url: string) => {
            const path = new URL(url).pathname + new URL(url).search;
            if (path === "/public/styles?category=bob") return answer({ styles: bobs });
            const slug = path.replace("/public/styles/", "");
            const found = [...cards, ...bobs].find((c) => c.slug === slug);
            return answer({ style: style(slug, found?.name ?? slug) });
        }),
    );
});

afterEach(() => {
    vi.unstubAllGlobals();
});

function renderShowroom() {
    return render(
        <ShopProvider shop={shop}>
            <Showroom
                start={{
                    filter: { kind: "all" },
                    styles: cards,
                    style: style("body-wave", "Body Wave"),
                }}
            />
        </ShopProvider>,
    );
}

describe("Showroom", () => {
    it("swaps the chosen style in place and keeps the address in step", async () => {
        const user = userEvent.setup();
        renderShowroom();
        expect(screen.getByRole("heading", { level: 1, name: "Body Wave" })).toBeVisible();
        expect(screen.getByText("Style 1 of 3")).toBeVisible();

        const strip = screen.getByRole("region", { name: /More styles/ });
        await user.click(within(strip).getByRole("link", { name: /Kinky/ }));
        expect(window.location.pathname).toBe("/styles/kinky");
        expect(await screen.findByRole("heading", { level: 1, name: "Kinky" })).toBeVisible();
        expect(screen.getByText("Style 2 of 3")).toBeVisible();
        expect(within(strip).getByRole("link", { name: /Kinky/ })).toHaveAttribute(
            "aria-current",
            "true",
        );

        await user.click(screen.getByRole("button", { name: "Next style" }));
        expect(await screen.findByRole("heading", { level: 1, name: "Deep" })).toBeVisible();
        expect(screen.getByRole("button", { name: "Next style" })).toBeDisabled();
    });

    it("saves the style on the stage to this device", async () => {
        const user = userEvent.setup();
        window.localStorage.clear();
        renderShowroom();
        await user.click(screen.getByRole("button", { name: "Save this style" }));
        expect(screen.getByRole("button", { name: /Remove from saved/ })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
        expect(JSON.parse(window.localStorage.getItem("deski.saved")!)).toEqual([
            { slug: "body-wave", name: "Body Wave", imageUrl: cards[0]!.imageUrl },
        ]);
    });

    it("keeps the list it was opened from: back link and strip name it", () => {
        window.history.replaceState(null, "", "/styles/short-bob?category=bob");
        render(
            <ShopProvider shop={shop}>
                <Showroom
                    start={{
                        filter: { kind: "category", slug: "bob" },
                        styles: bobs,
                        style: style("short-bob", "Short Bob"),
                    }}
                />
            </ShopProvider>,
        );
        expect(screen.getByRole("link", { name: "Bob" })).toHaveAttribute(
            "href",
            "/styles?category=bob",
        );
        expect(screen.getByRole("region", { name: /More in Bob/ })).toBeInTheDocument();
        expect(screen.getByText("Style 1 of 1")).toBeVisible();
    });
});
