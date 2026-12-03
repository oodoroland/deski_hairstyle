import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-error";
import { renderWithQuery } from "@/test/render-with-query";
import { ProductCreateForm } from "./product-create-form";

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

/** Steps can be opened in any order from the step bar, as in the app. */
async function openStep(user: ReturnType<typeof userEvent.setup>, name: string) {
    const steps = screen.getByRole("navigation", { name: "Steps" });
    // The name gains ", has errors" when the step has one.
    await user.click(within(steps).getByRole("button", { name: (n) => n.startsWith(name) }));
}

function setup() {
    const user = userEvent.setup();
    renderWithQuery(<ProductCreateForm />);
    return { user, submit: mainButton("Publish Product") };
}

/** Name on Details, price on Price & Stock: the least a product needs. */
async function fillRequired(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText("Product Name"), "Bob");
    await openStep(user, "Price & Stock");
    await user.type(screen.getByLabelText("Price (₦)"), "100");
}

beforeEach(() => {
    push.mockReset();
    replace.mockClear();
    nav.set("/dashboard/products/new");
    createProductMock.mockReset();
});

describe("ProductCreateForm", () => {
    it("sends a single version with prices in kobo, then opens the product", async () => {
        createProductMock.mockResolvedValue({ product: { id: "p1" } });
        const { user, submit } = setup();

        await user.type(screen.getByLabelText("Product Name"), " Bone Straight ");
        await user.selectOptions(await screen.findByLabelText("Category"), "Wigs");
        await user.type(screen.getByLabelText("Key Features"), "100% Human Hair{Enter}HD Lace,");
        await user.type(screen.getByLabelText("Tags"), "Lace Front{Enter}");
        await user.click(screen.getByRole("checkbox", { name: "Glueless (easy to wear)" }));
        await user.click(screen.getByRole("checkbox", { name: "Everyday wear" }));
        await user.click(screen.getByRole("button", { name: "Next: Media" }));
        await user.click(screen.getByRole("button", { name: "Next: Versions" }));
        // One version is the starting answer: no options to fill in.
        expect(screen.getByRole("radio", { name: /One version/ })).toBeChecked();
        await user.click(screen.getByRole("button", { name: "Next: Price & Stock" }));
        await user.type(screen.getByLabelText("Price (₦)"), "25,000.50");
        await user.type(screen.getByLabelText("Compare at Price (₦)"), "30000");
        await user.type(screen.getByLabelText("Cost Price (₦)"), "18000");
        await user.type(screen.getByLabelText("Stock Quantity"), "6");
        await user.click(submit);

        await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/products/p1"));
        expect(createProductMock).toHaveBeenCalledWith({
            name: "Bone Straight",
            description: "",
            features: ["100% Human Hair", "HD Lace"],
            tags: ["Lace Front"],
            looks: ["EVERYDAY", "GLUELESS"],
            categoryId: "c1",
            status: "PUBLISHED",
            publishAt: null,
            variants: [
                {
                    priceKobo: 2_500_050,
                    compareAtPriceKobo: 3_000_000,
                    costPriceKobo: 1_800_000,
                    openingStock: 6,
                    options: [],
                },
            ],
            defaultIndex: 0,
        });
    });

    it("shows field errors without calling the API", async () => {
        const { user, submit } = setup();
        await openStep(user, "Price & Stock");
        await user.type(screen.getByLabelText("Price (₦)"), "free");
        await user.click(submit);

        expect(await screen.findByText("Name is required.")).toBeInTheDocument();
        expect(screen.getByText("Enter a price like 25000 or 25000.50.")).toBeInTheDocument();
        expect(createProductMock).not.toHaveBeenCalled();
    });

    it("ignores duplicate features and removes them by button or Backspace", async () => {
        const { user } = setup();
        const input = screen.getByLabelText("Key Features");
        await user.type(input, "Soft{Enter}soft{Enter}Long-lasting{Enter}");
        expect(screen.getAllByRole("button", { name: /^Remove / })).toHaveLength(2);

        await user.click(screen.getByRole("button", { name: "Remove Soft" }));
        await user.type(input, "{Backspace}");
        expect(screen.queryAllByRole("button", { name: /^Remove / })).toHaveLength(0);
    });

    it("shows a conflict from the API", async () => {
        createProductMock.mockRejectedValue(
            new ApiError(409, "CONFLICT", "A product with this name already exists."),
        );
        const { user, submit } = setup();
        await fillRequired(user);
        await user.click(submit);

        expect(await screen.findByRole("alert")).toHaveTextContent("already exists");
        expect(push).not.toHaveBeenCalled();
    });

    it("saves a draft, or schedules for the chosen time", async () => {
        createProductMock.mockResolvedValue({ product: { id: "p1" } });
        const { user } = setup();
        await fillRequired(user);

        await user.click(screen.getByRole("radio", { name: "Schedule for later" }));
        await user.click(mainButton("Schedule Product"));
        expect(await screen.findByText("Choose a date and time.")).toBeInTheDocument();
        expect(createProductMock).not.toHaveBeenCalled();

        await user.type(screen.getByLabelText("Publish on"), "2030-01-15T10:30");
        await user.click(mainButton("Schedule Product"));
        await waitFor(() => expect(createProductMock).toHaveBeenCalledTimes(1));
        expect(createProductMock.mock.calls[0]![0]).toMatchObject({
            status: "PUBLISHED",
            publishAt: new Date("2030-01-15T10:30").toISOString(),
        });
    });

    it("sends a draft with no publish date", async () => {
        createProductMock.mockResolvedValue({ product: { id: "p1" } });
        const { user } = setup();
        await fillRequired(user);
        await user.click(screen.getByRole("radio", { name: "Save as draft" }));
        await user.click(mainButton("Save Draft"));
        await waitFor(() =>
            expect(createProductMock.mock.calls[0]![0]).toMatchObject({
                status: "DRAFT",
                publishAt: null,
            }),
        );
    });

    it("opens the step that holds the first error", async () => {
        const { user, submit } = setup();
        await openStep(user, "Price & Stock");
        await user.type(screen.getByLabelText("Price (₦)"), "100");

        // Publishing from the last step without a name goes back to Details and marks it.
        await user.click(submit);
        expect(replace).toHaveBeenLastCalledWith("/dashboard/products/new", { scroll: false });
        expect(await screen.findByText("Name is required.")).toBeVisible();
        expect(screen.getByRole("button", { name: /Details.*has errors/ })).toBeInTheDocument();
        expect(createProductMock).not.toHaveBeenCalled();
    });

    it("does not submit when Enter is pressed in a text box", async () => {
        const { user } = setup();
        await user.type(screen.getByLabelText("Product Name"), "Bob{Enter}");
        await openStep(user, "Price & Stock");
        await user.type(screen.getByLabelText("Price (₦)"), "100{Enter}");
        expect(createProductMock).not.toHaveBeenCalled();
        expect(screen.queryByText("Name is required.")).not.toBeInTheDocument();
    });

    it("clears an error as soon as the field is corrected, without saving again", async () => {
        const { user, submit } = setup();
        await openStep(user, "Price & Stock");
        await user.type(screen.getByLabelText("Price (₦)"), "free");
        await user.click(submit);
        expect(await screen.findByText("Name is required.")).toBeVisible();
        expect(screen.getByRole("button", { name: /Details.*has errors/ })).toBeInTheDocument();

        await user.type(screen.getByLabelText("Product Name"), "Bob");
        expect(screen.queryByText("Name is required.")).not.toBeInTheDocument();
        await openStep(user, "Price & Stock");
        // Other fields keep their errors until they are corrected too.
        expect(screen.getByText("Enter a price like 25000 or 25000.50.")).toBeVisible();

        await user.clear(screen.getByLabelText("Price (₦)"));
        await user.type(screen.getByLabelText("Price (₦)"), "100");
        expect(screen.queryByText("Enter a price like 25000 or 25000.50.")).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /has errors/ })).not.toBeInTheDocument();
        expect(createProductMock).not.toHaveBeenCalled();
    });
});
