import { screen, waitFor } from "@testing-library/react";
import { renderWithQuery } from "@/test/render-with-query";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-error";
import { StockChangeForm } from "./stock-change-form";

const restockMock = vi.fn();
const adjustMock = vi.fn();
vi.mock("../inventory-api", () => ({
    restock: (...args: unknown[]) => restockMock(...args),
    adjust: (...args: unknown[]) => adjustMock(...args),
}));

const onDone = vi.fn();

function renderForm(mode: "restock" | "adjust") {
    const user = userEvent.setup();
    renderWithQuery(
        <StockChangeForm variantId="v1" mode={mode} onDone={onDone} onCancel={vi.fn()} />,
    );
    return user;
}

beforeEach(() => {
    restockMock.mockReset().mockResolvedValue({ onHand: 10 });
    adjustMock.mockReset().mockResolvedValue({ onHand: 8 });
    onDone.mockReset();
});

describe("StockChangeForm", () => {
    it("restocks with an optional note", async () => {
        const user = renderForm("restock");
        await user.type(screen.getByLabelText("Quantity received"), "10");
        await user.click(screen.getByRole("button", { name: "Add stock" }));
        await waitFor(() => expect(onDone).toHaveBeenCalled());
        expect(restockMock).toHaveBeenCalledWith("v1", 10, "");
    });

    it("sends a removal as a negative change and requires a reason", async () => {
        const user = renderForm("adjust");
        await user.type(screen.getByLabelText("Quantity"), "2");
        await user.click(screen.getByRole("button", { name: "Save adjustment" }));
        expect(await screen.findByText("Say why the stock changed.")).toBeInTheDocument();
        expect(adjustMock).not.toHaveBeenCalled();

        await user.type(screen.getByLabelText("Reason"), "Damaged");
        await user.click(screen.getByRole("button", { name: "Save adjustment" }));
        await waitFor(() => expect(adjustMock).toHaveBeenCalledWith("v1", -2, "Damaged"));
    });

    it("rejects non-whole quantities and shows API refusals", async () => {
        adjustMock.mockRejectedValue(new ApiError(409, "CONFLICT", "Not enough stock: 1 on hand."));
        const user = renderForm("adjust");
        await user.type(screen.getByLabelText("Quantity"), "1.5");
        await user.type(screen.getByLabelText("Reason"), "Recount");
        await user.click(screen.getByRole("button", { name: "Save adjustment" }));
        expect(await screen.findByText(/whole number/)).toBeInTheDocument();

        await user.clear(screen.getByLabelText("Quantity"));
        await user.type(screen.getByLabelText("Quantity"), "5");
        await user.click(screen.getByRole("button", { name: "Save adjustment" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("Not enough stock: 1 on hand.");
        expect(onDone).not.toHaveBeenCalled();
    });

    it("clears the reason error as soon as one is typed", async () => {
        const user = renderForm("adjust");
        await user.type(screen.getByLabelText("Quantity"), "2");
        await user.click(screen.getByRole("button", { name: "Save adjustment" }));
        expect(await screen.findByText("Say why the stock changed.")).toBeInTheDocument();

        await user.type(screen.getByLabelText("Reason"), "D");
        expect(screen.queryByText("Say why the stock changed.")).not.toBeInTheDocument();
    });
});
