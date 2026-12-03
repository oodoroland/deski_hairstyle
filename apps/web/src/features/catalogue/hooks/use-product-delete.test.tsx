import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "@/test/render-with-query";
import { ApiError } from "@/lib/api-error";
import { useProductDelete } from "./use-product-delete";

const deleteMock = vi.fn();
const hideMock = vi.fn();
vi.mock("../catalogue-api", () => ({
    deleteProduct: (...args: unknown[]) => deleteMock(...args),
    hideProduct: (...args: unknown[]) => hideMock(...args),
}));

const HAS_ORDERS =
    "This product has orders, so it cannot be deleted. Save it as a draft to hide it from the shop.";

function DeleteButton({ status }: { status: "DRAFT" | "PUBLISHED" }) {
    const { remove } = useProductDelete();
    return (
        <button type="button" onClick={() => remove({ id: "p1", name: "Bone Straight", status })}>
            Delete
        </button>
    );
}

async function deleteAndConfirm(status: "DRAFT" | "PUBLISHED") {
    const user = userEvent.setup();
    renderWithQuery(<DeleteButton status={status} />);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Delete product" }));
    return user;
}

beforeEach(() => {
    deleteMock.mockReset().mockResolvedValue(undefined);
    hideMock.mockReset().mockResolvedValue({ product: { id: "p1", name: "Bone Straight" } });
});

describe("useProductDelete", () => {
    it("deletes after confirming", async () => {
        await deleteAndConfirm("PUBLISHED");
        await waitFor(() => expect(deleteMock).toHaveBeenCalledWith("p1"));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("explains a refusal in a modal and offers to save a product on sale as a draft", async () => {
        deleteMock.mockRejectedValue(new ApiError(409, "CONFLICT", HAS_ORDERS));
        const user = await deleteAndConfirm("PUBLISHED");
        const dialog = await screen.findByRole("dialog", {
            name: '"Bone Straight" cannot be deleted',
        });
        expect(dialog).toHaveTextContent("Save it as a draft to hide it from the shop");
        await user.click(within(dialog).getByRole("button", { name: "Save as draft" }));
        await waitFor(() => expect(hideMock).toHaveBeenCalledWith("p1"));
    });

    it("only explains when the product is already a draft", async () => {
        deleteMock.mockRejectedValue(new ApiError(409, "CONFLICT", HAS_ORDERS));
        const user = await deleteAndConfirm("DRAFT");
        const dialog = await screen.findByRole("dialog");
        expect(dialog).toHaveTextContent("It is already a draft");
        expect(within(dialog).queryByRole("button", { name: "Save as draft" })).toBeNull();
        expect(within(dialog).queryByRole("button", { name: "Cancel" })).toBeNull();
        await user.click(within(dialog).getByRole("button", { name: "OK" }));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(hideMock).not.toHaveBeenCalled();
    });
});
