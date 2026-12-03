import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ConfirmProvider, useConfirm } from "./confirm-dialog";

function DeleteButton() {
    const confirm = useConfirm();
    const [answer, setAnswer] = useState("none");
    return (
        <>
            <button
                type="button"
                onClick={async () => {
                    const yes = await confirm({
                        title: "Delete Bone Straight?",
                        message: "This cannot be undone.",
                        confirmLabel: "Delete product",
                        tone: "danger",
                    });
                    setAnswer(String(yes));
                }}
            >
                Delete
            </button>
            <p>answer: {answer}</p>
        </>
    );
}

function renderButton() {
    const user = userEvent.setup();
    render(
        <ConfirmProvider>
            <DeleteButton />
        </ConfirmProvider>,
    );
    return user;
}

describe("useConfirm", () => {
    it("asks in a modal and resolves true on the action button", async () => {
        const user = renderButton();
        await user.click(screen.getByRole("button", { name: "Delete" }));
        const dialog = screen.getByRole("dialog", { name: "Delete Bone Straight?" });
        expect(dialog).toHaveAccessibleDescription("This cannot be undone.");
        // The safe choice has focus, so Enter never destroys anything.
        expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
        await user.click(screen.getByRole("button", { name: "Delete product" }));
        expect(await screen.findByText("answer: true")).toBeInTheDocument();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it.each([
        [
            "Cancel",
            (user: ReturnType<typeof userEvent.setup>) =>
                user.click(screen.getByRole("button", { name: "Cancel" })),
        ],
        [
            "the close button",
            (user: ReturnType<typeof userEvent.setup>) =>
                user.click(screen.getByRole("button", { name: "Close" })),
        ],
    ])("resolves false on %s and gives focus back", async (_name, dismiss) => {
        const user = renderButton();
        const opener = screen.getByRole("button", { name: "Delete" });
        await user.click(opener);
        await dismiss(user);
        expect(await screen.findByText("answer: false")).toBeInTheDocument();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(opener).toHaveFocus();
    });
});
