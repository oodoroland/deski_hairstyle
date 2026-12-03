import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "@/test/render-with-query";
import type { Product, Variant } from "../catalogue-schemas";
import { VariantList } from "./variant-list";

const api = vi.hoisted(() => ({
    addVariant: vi.fn(),
    updateVariant: vi.fn(),
    addOption: vi.fn(),
}));
vi.mock("../catalogue-api", () => api);

const variant = (id: string, length: string, extra: Partial<Variant> = {}): Variant => ({
    id,
    sku: `BS-${id}`,
    options: [
        { name: "Length", value: length },
        { name: "Colour", value: "Red" },
    ],
    priceKobo: 1_300_000,
    compareAtPriceKobo: null,
    costPriceKobo: null,
    onHand: 2,
    isDefault: false,
    isActive: true,
    ...extra,
});

const product = (overrides: Partial<Product> = {}): Product => ({
    id: "p1",
    name: "Bone Straight",
    description: "",
    features: [],
    tags: [],
    looks: [],
    status: "PUBLISHED",
    publishAt: null,
    category: null,
    options: [
        { name: "Length", values: ['16"', '20"'] },
        { name: "Colour", values: ["Red"] },
    ],
    variants: [variant("1", '16"', { isDefault: true }), variant("2", '20"', { isActive: false })],
    ...overrides,
});

beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset());
});

describe("VariantList", () => {
    it("shows shared options once and one short line per variant", () => {
        renderWithQuery(<VariantList product={product()} />);
        expect(screen.getByText(/Same for all/)).toHaveTextContent("ColourRed");
        const first = screen.getByRole("article", { name: 'Length: 16" · Colour: Red' });
        expect(first).toHaveTextContent('16"BS-1');
        expect(first).toHaveTextContent("Default");
        expect(first).not.toHaveTextContent("Colour");
        const second = screen.getByRole("article", { name: 'Length: 20" · Colour: Red' });
        expect(second).toHaveTextContent("Not on sale");
    });

    it("edits a variant's option from the product's values and makes it the default", async () => {
        api.updateVariant.mockResolvedValue({ variant: variant("2", '16"') });
        const user = userEvent.setup();
        renderWithQuery(<VariantList product={product()} />);

        await user.click(screen.getByRole("button", { name: 'Edit Length: 20" · Colour: Red' }));
        expect(screen.getByLabelText("Length")).toHaveValue('20"');
        await user.selectOptions(screen.getByLabelText("Length"), "New value…");
        await user.type(screen.getByLabelText("New Length"), '24"');
        await user.click(screen.getByRole("checkbox", { name: /Default/ }));
        expect(screen.getByRole("checkbox", { name: /On sale/ })).toBeChecked();
        await user.click(screen.getByRole("button", { name: "Save variant" }));

        await waitFor(() => expect(api.updateVariant).toHaveBeenCalledTimes(1));
        expect(api.updateVariant.mock.calls[0]![2]).toMatchObject({
            options: [
                { name: "Length", value: '24"' },
                { name: "Colour", value: "Red" },
            ],
            isDefault: true,
            isActive: true,
        });
    });

    it("asks a single-version product what its versions differ by first", async () => {
        api.addOption.mockResolvedValue({ product: product() });
        const user = userEvent.setup();
        const single = product({
            options: [],
            variants: [{ ...variant("1", ""), options: [], isDefault: true }],
        });
        renderWithQuery(<VariantList product={single} />);
        expect(within(screen.getByRole("article")).getByText("Standard")).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Add versions" }));
        await user.type(screen.getByLabelText("Option name"), "Length");
        await user.type(screen.getByLabelText("This version's value"), '16"');
        await user.click(screen.getByRole("button", { name: "Add option" }));

        await waitFor(() =>
            expect(api.addOption).toHaveBeenCalledWith("p1", { name: "Length", value: '16"' }),
        );
    });
});
