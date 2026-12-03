import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "@/test/render-with-query";
import { ApiError } from "@/lib/api-error";
import { CategoryManager } from "./category-manager";

const api = {
    listCategories: vi.fn(),
    createCategory: vi.fn(),
    renameCategory: vi.fn(),
    deleteCategory: vi.fn(),
};
vi.mock("../catalogue-api", () => ({
    listCategories: (...args: unknown[]) => api.listCategories(...args),
    createCategory: (...args: unknown[]) => api.createCategory(...args),
    renameCategory: (...args: unknown[]) => api.renameCategory(...args),
    deleteCategory: (...args: unknown[]) => api.deleteCategory(...args),
}));

const wigs = { id: "c1", name: "Lace wigs", productCount: 3 };
const empty = { id: "c2", name: "Closures", productCount: 0 };

function renderManager() {
    const user = userEvent.setup();
    renderWithQuery(<CategoryManager />);
    return user;
}

beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset());
    api.listCategories.mockResolvedValue({ items: [wigs, empty] });
    api.createCategory.mockImplementation(async (name: string) => ({
        category: { id: "new", name, productCount: 0 },
    }));
    api.deleteCategory.mockResolvedValue(undefined);
});

describe("CategoryManager", () => {
    it("links product counts to the filtered product list, and offers delete only when empty", async () => {
        renderManager();
        const list = await screen.findByRole("list", { name: "Categories" });
        expect(within(list).getByRole("link", { name: "3 products" })).toHaveAttribute(
            "href",
            "/dashboard/products?category=c1",
        );
        expect(within(list).getByText("No products yet")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Delete Lace wigs" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Delete Closures" })).toBeInTheDocument();
    });

    it("adds a typed category, or a suggestion in one tap, hiding suggestions already used", async () => {
        const user = renderManager();
        await screen.findByRole("list", { name: "Categories" });
        expect(screen.queryByRole("button", { name: "Lace wigs" })).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Bundles" }));
        await waitFor(() => expect(api.createCategory).toHaveBeenCalledWith("Bundles"));

        await user.type(screen.getByLabelText("New category"), "Hair oils");
        await user.click(screen.getByRole("button", { name: "Add category" }));
        await waitFor(() => expect(api.createCategory).toHaveBeenCalledWith("Hair oils"));
        await waitFor(() => expect(screen.getByLabelText("New category")).toHaveValue(""));
    });

    it("shows why a category could not be added", async () => {
        api.createCategory.mockRejectedValue(
            new ApiError(409, "CONFLICT", "A category with this name already exists."),
        );
        const user = renderManager();
        await user.type(await screen.findByLabelText("New category"), "Closures");
        await user.click(screen.getByRole("button", { name: "Add category" }));
        expect(
            await screen.findByText("A category with this name already exists."),
        ).toBeInTheDocument();
    });

    it("renames in place; Escape cancels", async () => {
        api.renameCategory.mockResolvedValue({ category: { ...wigs, name: "Wigs" } });
        const user = renderManager();
        await screen.findByRole("list", { name: "Categories" });
        const [renameWigs] = screen.getAllByRole("button", { name: "Rename" });

        await user.click(renameWigs!);
        await user.keyboard("{Escape}");
        expect(screen.queryByLabelText("New name for Lace wigs")).not.toBeInTheDocument();

        await user.click(screen.getAllByRole("button", { name: "Rename" })[0]!);
        const input = screen.getByLabelText("New name for Lace wigs");
        await user.clear(input);
        await user.type(input, "Wigs{Enter}");
        await waitFor(() => expect(api.renameCategory).toHaveBeenCalledWith("c1", "Wigs"));
    });
});
