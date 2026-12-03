import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "@/test/render-with-query";
import { CustomerList } from "./customer-list";

const listCustomers = vi.fn();
vi.mock("../orders-api", () => ({ listCustomers: (...args: unknown[]) => listCustomers(...args) }));

const customer = (overrides: object) => ({
    id: "c1",
    name: "Amara Cole",
    phone: "+2348034567890",
    email: "amara.cole@gmail.com",
    address: "",
    orderCount: 12,
    cancelledCount: 0,
    totalSpentKobo: 154_000_000,
    lastOrderAt: "2026-11-27T10:00:00.000Z",
    createdAt: "2026-01-01T10:00:00.000Z",
    isRepeat: true,
    isVip: false,
    ...overrides,
});

beforeEach(() => {
    listCustomers.mockReset().mockResolvedValue({
        items: [
            customer({}),
            customer({
                id: "c2",
                name: "Grace Dike",
                orderCount: 28,
                totalSpentKobo: 389_000_000,
                isVip: true,
            }),
            customer({
                id: "c3",
                name: "Chidinma Ibe",
                email: null,
                orderCount: 1,
                cancelledCount: 2,
                isRepeat: false,
            }),
        ],
        page: 1,
        limit: 20,
        total: 3,
    });
});

describe("CustomerList", () => {
    it("shows badges, totals, and cancelled orders apart from orders", async () => {
        renderWithQuery(<CustomerList />);
        const amara = await screen.findByRole("row", { name: /Amara Cole/ });
        expect(amara).toHaveTextContent("Repeat");
        expect(amara).toHaveTextContent("+234 803 456 7890");
        expect(amara).toHaveTextContent("₦1,540,000");
        expect(screen.getByRole("row", { name: /Grace Dike/ })).toHaveTextContent("VIP");

        const chidinma = screen.getByRole("row", { name: /Chidinma Ibe/ });
        expect(within(chidinma).getByText("CI")).toBeInTheDocument();
        expect(chidinma).toHaveTextContent("1");
        expect(chidinma).toHaveTextContent("2 cancelled");
        expect(chidinma).not.toHaveTextContent("Repeat");
        expect(screen.getByText("Showing 1–3 of 3 customers")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Edit Amara Cole" })).toHaveAttribute(
            "href",
            "/dashboard/customers/c1?edit=1",
        );
    });

    it("sorts by a column, biggest first, then flips", async () => {
        const user = userEvent.setup();
        renderWithQuery(<CustomerList />);
        await screen.findByRole("row", { name: /Amara Cole/ });
        await user.click(screen.getByRole("button", { name: "Total Spent" }));
        await waitFor(() =>
            expect(listCustomers).toHaveBeenLastCalledWith(
                expect.objectContaining({ sort: "spent", dir: "desc" }),
                expect.anything(),
            ),
        );
        await user.click(screen.getByRole("button", { name: "Total Spent" }));
        await waitFor(() =>
            expect(listCustomers).toHaveBeenLastCalledWith(
                expect.objectContaining({ sort: "spent", dir: "asc" }),
                expect.anything(),
            ),
        );
    });
});
