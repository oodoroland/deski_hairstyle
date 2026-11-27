import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-error";
import { ProductCreateForm } from "./product-create-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({
    useRouter: () => ({ push, replace: vi.fn() }),
    usePathname: () => "/dashboard/products/new",
}));

const createProductMock = vi.fn();
vi.mock("../catalogue-api", () => ({
    createProduct: (...args: unknown[]) => createProductMock(...args),
    listCategories: () => Promise.resolve({ items: [{ id: "c1", name: "Wigs", productCount: 0 }] }),
}));

function setup() {
    const user = userEvent.setup();
    render(<ProductCreateForm />);
    return { user, submit: screen.getByRole("button", { name: "Save product" }) };
}

beforeEach(() => {
    push.mockReset();
    createProductMock.mockReset();
});

describe("ProductCreateForm", () => {
    it("sends kobo, the chosen category and filled options, then opens the product", async () => {
        createProductMock.mockResolvedValue({ product: { id: "p1" } });
        const { user, submit } = setup();

        await user.type(screen.getByLabelText("Name"), " Bone Straight ");
        await user.selectOptions(await screen.findByLabelText("Category"), "Wigs");
        await user.type(screen.getByLabelText("Price (₦)"), "25,000.50");
        await user.type(screen.getByLabelText("Old price (₦, optional)"), "30000");
        await user.click(screen.getByRole("button", { name: "Add option" }));
        await user.type(screen.getByLabelText("Option 1 name"), "Length");
        await user.type(screen.getByLabelText("Option 1 value"), "16 inch");
        await user.click(submit);

        await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/products/p1"));
        expect(createProductMock).toHaveBeenCalledWith({
            name: "Bone Straight",
            description: "",
            categoryId: "c1",
            variant: {
                priceKobo: 2_500_050,
                compareAtPriceKobo: 3_000_000,
                options: [{ name: "Length", value: "16 inch" }],
            },
        });
    });

    it("shows field errors without calling the API", async () => {
        const { user, submit } = setup();
        await user.type(screen.getByLabelText("Price (₦)"), "free");
        await user.click(submit);

        expect(await screen.findByText("Name is required.")).toBeInTheDocument();
        expect(screen.getByText("Enter a price like 25000 or 25000.50.")).toBeInTheDocument();
        expect(createProductMock).not.toHaveBeenCalled();
    });

    it("shows a conflict from the API", async () => {
        createProductMock.mockRejectedValue(
            new ApiError(409, "CONFLICT", "A product with this name already exists."),
        );
        const { user, submit } = setup();
        await user.type(screen.getByLabelText("Name"), "Bob");
        await user.type(screen.getByLabelText("Price (₦)"), "100");
        await user.click(submit);

        expect(await screen.findByRole("alert")).toHaveTextContent("already exists");
        expect(push).not.toHaveBeenCalled();
    });
});
