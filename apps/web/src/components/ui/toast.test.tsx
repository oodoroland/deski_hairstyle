import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider, useToast } from "./toast";

function Trigger() {
    const toast = useToast();
    return (
        <>
            <button onClick={() => toast.success("Product published", "Bone Straight is live.")}>
                ok
            </button>
            <button onClick={() => toast.error("Could not save")}>fail</button>
        </>
    );
}

// fireEvent, not user-event: user-event waits on real timers and hangs under fake ones.
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

function setup() {
    render(
        <ToastProvider>
            <Trigger />
        </ToastProvider>,
    );
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("toasts", () => {
    it("announces a success and hides it after 4 seconds", () => {
        setup();
        click("ok");
        const region = screen.getByRole("region", { name: "Notifications" });
        expect(region).toHaveTextContent("Product published");
        expect(region).toHaveTextContent("Bone Straight is live.");

        act(() => vi.advanceTimersByTime(3900));
        expect(region).toHaveTextContent("Product published");
        act(() => vi.advanceTimersByTime(200));
        expect(region).not.toHaveTextContent("Product published");
    });

    it("keeps errors longer, and can be dismissed early", () => {
        setup();
        click("fail");
        act(() => vi.advanceTimersByTime(5000));
        expect(screen.getByText("Could not save")).toBeInTheDocument();

        click("Dismiss notification");
        expect(screen.queryByText("Could not save")).not.toBeInTheDocument();
    });

    it("shows at most three at a time, newest kept", () => {
        setup();
        for (let i = 0; i < 4; i++) click("ok");
        expect(screen.getAllByText("Product published")).toHaveLength(3);
    });

    it("pauses while hovered", () => {
        setup();
        click("ok");
        fireEvent.mouseEnter(screen.getByText("Product published").closest("li")!);
        act(() => vi.advanceTimersByTime(10_000));
        expect(screen.getByText("Product published")).toBeInTheDocument();
        fireEvent.mouseLeave(screen.getByText("Product published").closest("li")!);
        act(() => vi.advanceTimersByTime(4100));
        expect(screen.queryByText("Product published")).not.toBeInTheDocument();
    });
});
