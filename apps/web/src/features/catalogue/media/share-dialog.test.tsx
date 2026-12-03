import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "@/test/render-with-query";
import { ShareDialog } from "./share-dialog";

const kitMock = vi.fn();
const downloadMock = vi.fn();
vi.mock("./share-api", () => ({
    getShareKit: (...args: unknown[]) => kitMock(...args),
    downloadShareFile: (...args: unknown[]) => downloadMock(...args),
}));

const kit = {
    caption: "Body Wave\n₦85,000\nOrder here: https://deskihair.com/looks/body-wave",
    link: "https://deskihair.com/looks/body-wave",
    isPublic: true,
    file: {
        kind: "IMAGE",
        url: "https://res.cloudinary.com/x/card.jpg",
        previewUrl: "https://res.cloudinary.com/x/card.jpg",
        filename: "body-wave-status.jpg",
        mimeType: "image/jpeg",
    },
};
const file = new File(["jpg"], "body-wave-status.jpg", { type: "image/jpeg" });
const writeText = vi.fn();

function renderDialog() {
    const user = userEvent.setup();
    // After setup: user-event installs its own clipboard.
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderWithQuery(<ShareDialog productId="p1" productName="Body Wave" onClose={vi.fn()} />);
    return user;
}

beforeEach(() => {
    kitMock.mockReset().mockResolvedValue(kit);
    downloadMock.mockReset().mockResolvedValue(file);
    writeText.mockReset().mockResolvedValue(undefined);
    vi.stubGlobal(
        "URL",
        Object.assign(URL, { createObjectURL: () => "blob:file", revokeObjectURL: vi.fn() }),
    );
});

describe("ShareDialog", () => {
    it("on a laptop: preview, editable caption, copy and download, no share sheet", async () => {
        Object.defineProperty(navigator, "canShare", { value: undefined, configurable: true });
        const user = renderDialog();
        expect(await screen.findByRole("img", { name: "Status card preview" })).toBeInTheDocument();
        expect(screen.getByLabelText("Caption")).toHaveValue(kit.caption);
        await waitFor(() =>
            expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute(
                "href",
                "blob:file",
            ),
        );
        expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute(
            "download",
            "body-wave-status.jpg",
        );
        expect(screen.queryByRole("button", { name: "Share" })).not.toBeInTheDocument();
        expect(
            screen.getByText(/download the file and post it from your phone/),
        ).toBeInTheDocument();

        await user.clear(screen.getByLabelText("Caption"));
        await user.type(screen.getByLabelText("Caption"), "New in!");
        await user.click(screen.getByRole("button", { name: "Copy caption" }));
        expect(writeText).toHaveBeenCalledWith("New in!");
    });

    it("on a phone: shares the file with the caption, and keeps the caption to paste", async () => {
        const share = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, "canShare", { value: () => true, configurable: true });
        Object.defineProperty(navigator, "share", { value: share, configurable: true });
        const user = renderDialog();
        await user.click(await screen.findByRole("button", { name: "Share" }));
        expect(share).toHaveBeenCalledWith({
            files: [file],
            text: kit.caption,
            title: "Body Wave",
        });
        expect(writeText).toHaveBeenCalledWith(kit.caption);
    });

    it("warns when customers cannot open the link yet", async () => {
        kitMock.mockResolvedValue({ ...kit, isPublic: false });
        renderDialog();
        expect(await screen.findByText(/not on the website yet/)).toBeInTheDocument();
    });
});
