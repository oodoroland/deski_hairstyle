import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-error";
import { renderWithQuery } from "@/test/render-with-query";
import { OrderForm } from "./order-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const api = vi.hoisted(() => ({
    createOrder: vi.fn(),
    listCustomers: vi.fn(),
    listStock: vi.fn(),
}));
vi.mock("../orders-api", () => ({
    createOrder: api.createOrder,
    listCustomers: api.listCustomers,
}));
vi.mock("@/features/inventory/inventory-api", () => ({ listStock: api.listStock }));

const stockItem = (variantId: string, value: string, available: number) => ({
    variantId,
    productId: "p1",
    productName: "Bone Straight",
    sku: `BS-${variantId}`,
    options: [{ name: "Length", value }],
    priceKobo: 2_500_000,
    onHand: available,
    reserved: 0,
    available,
    isActive: true,
    isLow: false,
});

beforeEach(() => {
    push.mockReset();
    Object.values(api).forEach((fn) => fn.mockReset());
    api.listCustomers.mockResolvedValue({ items: [], page: 1, limit: 20, total: 0 });
    api.listStock.mockResolvedValue({
        items: [stockItem("1", '16"', 3), stockItem("2", '20"', 0)],
        page: 1,
        limit: 50,
        total: 2,
        lowStockThreshold: 3,
    });
});

async function addItem(user: ReturnType<typeof userEvent.setup>, label: string) {
    await user.type(screen.getByRole("searchbox", { name: "Find an item to add" }), "bone");
    await user.click(await screen.findByRole("button", { name: `Add Bone Straight (${label})` }));
}

describe("OrderForm", () => {
    it("records the order with quantities and money in kobo, then opens it", async () => {
        api.createOrder.mockResolvedValue({ order: { id: "o1", number: "DH-0001" } });
        const user = userEvent.setup();
        renderWithQuery(<OrderForm />);

        await user.type(screen.getByLabelText("Phone number"), "0803 123 4567");
        await user.type(screen.getByLabelText("Customer name"), "Ada Obi");
        await addItem(user, 'Length: 16"');
        // Out of stock items cannot be added.
        expect(
            screen.getByRole("button", { name: 'Add Bone Straight (Length: 20")' }),
        ).toBeDisabled();
        const quantity = screen.getByRole("group", { name: /Quantity of Bone Straight/ });
        await user.click(within(quantity).getByRole("button", { name: "One more" }));
        await user.click(within(quantity).getByRole("button", { name: "One more" }));
        // Never more than is available.
        expect(within(quantity).getByRole("button", { name: "One more" })).toBeDisabled();
        await user.click(screen.getByRole("radio", { name: "Instagram" }));
        await user.click(screen.getByRole("radio", { name: "Delivery" }));
        await user.type(screen.getByLabelText("Delivery address"), "12 Admiralty Way, Lekki");
        await user.type(screen.getByLabelText("Discount (₦)"), "5,000");
        await user.type(screen.getByLabelText("Delivery fee (₦)"), "3000");
        expect(screen.getAllByText("₦73,000").length).toBeGreaterThan(0);
        await user.click(screen.getAllByRole("button", { name: "Record order" })[0]!);

        await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/orders/o1"));
        expect(api.createOrder).toHaveBeenCalledWith({
            customer: { name: "Ada Obi", phone: "0803 123 4567", email: "" },
            source: "INSTAGRAM",
            items: [{ variantId: "1", quantity: 3 }],
            deliveryMethod: "DELIVERY",
            deliveryAddress: "12 Admiralty Way, Lekki",
            discountKobo: 500_000,
            deliveryFeeKobo: 300_000,
            note: "",
        });
    });

    it("says what is missing before sending anything", async () => {
        const user = userEvent.setup();
        renderWithQuery(<OrderForm />);
        await user.click(screen.getAllByRole("button", { name: "Record order" })[0]!);
        expect(await screen.findByText("Enter the customer's name.")).toBeInTheDocument();
        expect(screen.getByText("Enter the customer's phone number.")).toBeInTheDocument();
        expect(screen.getByText("Add at least one item.")).toBeInTheDocument();
        expect(api.createOrder).not.toHaveBeenCalled();
    });

    it("offers a returning customer's saved details", async () => {
        api.listCustomers.mockResolvedValue({
            items: [
                {
                    id: "c1",
                    name: "Ada Obi",
                    phone: "+2348031234567",
                    email: "ada@x.ng",
                    address: "5 Bode Thomas, Surulere",
                    orderCount: 3,
                    lastOrderAt: null,
                },
            ],
            page: 1,
            limit: 20,
            total: 1,
        });
        const user = userEvent.setup();
        renderWithQuery(<OrderForm />);
        await user.type(screen.getByLabelText("Phone number"), "08031234567");
        expect(await screen.findByText(/has ordered before \(3 orders\)/)).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Use saved details" }));
        expect(screen.getByLabelText("Customer name")).toHaveValue("Ada Obi");
        expect(screen.getByLabelText("Email (optional)")).toHaveValue("ada@x.ng");
        expect(screen.getByRole("radio", { name: "Delivery" })).toBeChecked();
        expect(screen.getByLabelText("Delivery address")).toHaveValue("5 Bode Thomas, Surulere");
    });

    it("shows when stock ran out before saving", async () => {
        api.createOrder.mockRejectedValue(
            new ApiError(
                409,
                "CONFLICT",
                'Not enough stock for Bone Straight (Length: 16"): 0 available.',
            ),
        );
        const user = userEvent.setup();
        renderWithQuery(<OrderForm />);
        await user.type(screen.getByLabelText("Phone number"), "08031234567");
        await user.type(screen.getByLabelText("Customer name"), "Ada");
        await addItem(user, 'Length: 16"');
        await user.click(screen.getAllByRole("button", { name: "Record order" })[0]!);
        expect(await screen.findByRole("alert")).toHaveTextContent("Not enough stock");
        expect(push).not.toHaveBeenCalled();
    });
});
