import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "@/test/render-with-query";
import { ProductCreateForm } from "./product-create-form";

/** Several variants at once on the add-product form. Mocks match product-create-form.test.tsx. */

/** A small URL store so `router.replace("?step=…")` really changes the step, as in the app. */
const nav = vi.hoisted(() => {
    let search = new URLSearchParams();
    const listeners = new Set<() => void>();
    return {
        get: () => search,
        subscribe: (listener: () => void) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        set: (url: string) => {
            search = new URLSearchParams(url.split("?")[1] ?? "");
            listeners.forEach((listener) => listener());
        },
    };
});
const push = vi.fn();
const replace = vi.fn((url: string) => nav.set(url));
vi.mock("next/navigation", async () => {
    const { useSyncExternalStore } = await import("react");
    return {
        useRouter: () => ({ push, replace }),
        usePathname: () => "/dashboard/products/new",
        useSearchParams: () => useSyncExternalStore(nav.subscribe, nav.get),
    };
});

/** The panel and the phone bar both carry the main button; either submits. */
const mainButton = (name: string) => screen.getAllByRole("button", { name })[0]!;

const createProductMock = vi.fn();
vi.mock("../catalogue-api", () => ({
    createProduct: (...args: unknown[]) => createProductMock(...args),
    listCategories: () => Promise.resolve({ items: [{ id: "c1", name: "Wigs", productCount: 0 }] }),
    listTags: () => Promise.resolve({ items: ["Lace Front"] }),
}));

async function openStep(user: ReturnType<typeof userEvent.setup>, name: string) {
    const steps = screen.getByRole("navigation", { name: "Steps" });
    // The name gains ", has errors" when the step has one.
    await user.click(within(steps).getByRole("button", { name: (n) => n.startsWith(name) }));
}

/** Name and shared price, then the Versions step with "Different versions" chosen. */
async function startWithVersions(user: ReturnType<typeof userEvent.setup>, price = "25000") {
    await user.type(screen.getByLabelText("Product Name"), "Bob");
    await openStep(user, "Price & Stock");
    await user.type(screen.getByLabelText("Price (₦)"), price);
    await openStep(user, "Versions");
    await user.click(screen.getByRole("radio", { name: /Different versions/ }));
}

const pick = async (user: ReturnType<typeof userEvent.setup>, group: string, value: string) =>
    user.click(
        within(screen.getByRole("group", { name: group })).getByRole("button", { name: value }),
    );

function setup() {
    const user = userEvent.setup();
    renderWithQuery(<ProductCreateForm />);
    return { user, submit: mainButton("Publish Product") };
}

beforeEach(() => {
    push.mockReset();
    replace.mockClear();
    nav.set("/dashboard/products/new");
    createProductMock.mockReset();
});

describe("ProductCreateForm with versions", () => {
    it("makes one version per combination, shows shared options once, and sends them all", async () => {
        createProductMock.mockResolvedValue({ product: { id: "p1" } });
        const { user, submit } = setup();
        await startWithVersions(user);

        await user.click(screen.getByRole("button", { name: "Length" }));
        await pick(user, "Length", '18"');
        await pick(user, "Length", '16"');
        await user.click(screen.getByRole("button", { name: "Texture" }));
        await pick(user, "Texture", "Straight");
        await pick(user, "Texture", "Curly");
        await user.click(screen.getByRole("button", { name: "Other option" }));
        await user.type(screen.getByLabelText("Option 3 name"), "Colour");
        await user.type(screen.getByLabelText("Colour values"), "Red{Enter}");
        expect(screen.getByText("Only one value: every version will have it.")).toBeInTheDocument();
        expect(screen.getByText(/This makes/)).toHaveTextContent("This makes 4 versions");

        await openStep(user, "Price & Stock");
        expect(screen.getByRole("heading", { name: "Versions (4)" })).toBeInTheDocument();
        expect(screen.getByText(/Same for all/)).toHaveTextContent("ColourRed");
        expect(screen.queryByLabelText("Stock Quantity")).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: 'Remove 16" · Curly' }));
        const price18 = screen.getByLabelText('Price (₦) for 18" · Straight');
        expect(price18).toHaveValue("25000");
        await user.clear(price18);
        await user.type(price18, "30000");
        await user.type(screen.getByLabelText('Stock for 16" · Straight'), "4");
        await user.click(screen.getByRole("radio", { name: 'Make 18" · Straight the default' }));
        await user.click(submit);

        await waitFor(() => expect(createProductMock).toHaveBeenCalledTimes(1));
        const sent = createProductMock.mock.calls[0]![0];
        const version = (length: string, texture: string, priceKobo: number, openingStock = 0) => ({
            priceKobo,
            compareAtPriceKobo: null,
            costPriceKobo: null,
            openingStock,
            options: [
                { name: "Length", value: length },
                { name: "Texture", value: texture },
                { name: "Colour", value: "Red" },
            ],
        });
        expect(sent.variants).toEqual([
            version('16"', "Straight", 2_500_000, 4),
            version('18"', "Straight", 3_000_000),
            version('18"', "Curly", 2_500_000),
        ]);
        expect(sent.defaultIndex).toBe(1);
    });

    it("marks the version that has a mistake", async () => {
        const { user, submit } = setup();
        await startWithVersions(user, "100");
        await user.click(screen.getByRole("button", { name: "Length" }));
        await pick(user, "Length", '12"');
        await pick(user, "Length", '14"');
        await openStep(user, "Price & Stock");
        await user.type(screen.getByLabelText('Stock for 14"'), "lots");
        await user.click(submit);

        expect(
            await screen.findByText("Stock: Enter a whole number from 0 to 10000."),
        ).toBeVisible();
        expect(screen.getByLabelText('Stock for 14"')).toHaveAttribute("aria-invalid", "true");
        expect(
            screen.getByRole("button", { name: /Price & Stock.*has errors/ }),
        ).toBeInTheDocument();
        expect(createProductMock).not.toHaveBeenCalled();
    });

    it("asks for an option when Different versions has none", async () => {
        const { user, submit } = setup();
        await startWithVersions(user);
        await user.click(submit);

        expect(await screen.findByText("Add an option, or choose One version.")).toBeVisible();
        expect(screen.getByRole("button", { name: /Versions.*has errors/ })).toBeInTheDocument();
        expect(createProductMock).not.toHaveBeenCalled();
    });
});
