import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "@/test/render-with-query";
import { ApiError } from "@/lib/api-error";
import type { Order } from "../order-schemas";
import { PaymentForm } from "./payment-form";

const recordMock = vi.fn();
vi.mock("../orders-api", () => ({
    recordPayment: (...args: unknown[]) => recordMock(...args),
}));

const onDone = vi.fn();
const order = { id: "o1", number: "DH-0001", source: "WHATSAPP", payments: [] } as unknown as Order;

function renderForm(overrides: Partial<Order> = {}) {
    const user = userEvent.setup();
    renderWithQuery(
        <PaymentForm order={{ ...order, ...overrides }} leftKobo={2_500_000} onDone={onDone} />,
    );
    return user;
}

beforeEach(() => {
    recordMock.mockReset().mockResolvedValue({ order: { ...order, balanceKobo: 0 } });
    onDone.mockReset();
});

describe("PaymentForm", () => {
    it("starts at what is left to pay, by transfer for online orders", async () => {
        const user = renderForm();
        expect(screen.getByLabelText("Amount (₦)")).toHaveValue("25000");
        expect(screen.getByRole("radio", { name: "Transfer" })).toBeChecked();
        await user.type(screen.getByLabelText("Note (optional)"), "GTBank 0042");
        await user.click(screen.getByRole("button", { name: "Save payment" }));
        await waitFor(() => expect(onDone).toHaveBeenCalled());
        expect(recordMock).toHaveBeenCalledWith({
            orderId: "o1",
            payment: { method: "BANK_TRANSFER", amountKobo: 2_500_000, note: "GTBank 0042" },
        });
    });

    it("defaults walk-in customers to cash and records a part payment", async () => {
        const user = renderForm({ source: "WALK_IN" });
        expect(screen.getByRole("radio", { name: "Cash" })).toBeChecked();
        await user.clear(screen.getByLabelText("Amount (₦)"));
        await user.type(screen.getByLabelText("Amount (₦)"), "10,000.50");
        await user.click(screen.getByRole("button", { name: "Save payment" }));
        await waitFor(() =>
            expect(recordMock).toHaveBeenCalledWith({
                orderId: "o1",
                payment: { method: "CASH", amountKobo: 1_000_050, note: "" },
            }),
        );
    });

    it("refuses empty amounts and more than is left, before asking the server", async () => {
        const user = renderForm();
        const amount = screen.getByLabelText("Amount (₦)");
        await user.clear(amount);
        await user.click(screen.getByRole("button", { name: "Save payment" }));
        expect(await screen.findByText("Enter the amount, e.g. 25,000.")).toBeInTheDocument();
        await user.type(amount, "30000");
        await user.click(screen.getByRole("button", { name: "Save payment" }));
        expect(await screen.findByText("At most ₦25,000 is left to pay.")).toBeInTheDocument();
        expect(recordMock).not.toHaveBeenCalled();
    });

    it("shows the server's refusal", async () => {
        recordMock.mockRejectedValue(
            new ApiError(409, "CONFLICT", "Order DH-0001 is already fully paid."),
        );
        const user = renderForm();
        await user.click(screen.getByRole("button", { name: "Save payment" }));
        expect(await screen.findByText("Order DH-0001 is already fully paid.")).toBeInTheDocument();
        expect(onDone).not.toHaveBeenCalled();
    });
});
