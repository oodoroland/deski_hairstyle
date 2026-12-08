import { useEffect, useState } from "react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "@/test/render-with-query";
import { PendingMediaPicker, type PendingMedia } from "./pending-media-picker";

const uploadMock = vi.fn();
vi.mock("@/lib/cloudinary-upload", () => ({
    uploadFile: (...args: unknown[]) => uploadMock(...args),
}));

let latest: PendingMedia[] = [];
function Harness() {
    const [media, setMedia] = useState<PendingMedia[]>([]);
    useEffect(() => {
        latest = media;
    }, [media]);
    return <PendingMediaPicker value={media} onChange={setMedia} />;
}

const photo = (name: string, bytes = 1000) =>
    new File([new Uint8Array(bytes)], name, { type: "image/jpeg" });

function renderPicker() {
    const user = userEvent.setup({ applyAccept: false });
    renderWithQuery(<Harness />);
    return { user, input: document.querySelector<HTMLInputElement>('input[type="file"]')! };
}

beforeEach(() => {
    let n = 0;
    uploadMock.mockReset().mockImplementation(async () => {
        n += 1;
        return { publicId: `deski/products/p${n}`, version: 1, signature: "a".repeat(40) };
    });
    vi.stubGlobal(
        "URL",
        Object.assign(URL, { createObjectURL: () => "blob:preview", revokeObjectURL: vi.fn() }),
    );
});

describe("PendingMediaPicker", () => {
    it("uploads photos in order and marks the first as the cover", async () => {
        const { user, input } = renderPicker();
        await user.upload(input, [photo("a.jpg"), photo("b.jpg")]);
        const grid = screen.getByRole("list", { name: "Photos and videos" });
        await waitFor(() => expect(within(grid).getAllByRole("img")).toHaveLength(2));
        expect(uploadMock).toHaveBeenCalledWith(
            expect.any(File),
            "productImage",
            expect.any(Function),
            undefined, // the owner's signature endpoint
        );
        expect(within(grid).getByText("Cover")).toBeInTheDocument();
        expect(latest.map((m) => m.upload.publicId)).toEqual([
            "deski/products/p1",
            "deski/products/p2",
        ]);

        await user.click(screen.getByRole("button", { name: "Move item 1 later" }));
        expect(latest.map((m) => m.upload.publicId)).toEqual([
            "deski/products/p2",
            "deski/products/p1",
        ]);
        await user.click(screen.getByRole("button", { name: "Remove item 1" }));
        expect(latest.map((m) => m.upload.publicId)).toEqual(["deski/products/p1"]);
    });

    it("refuses wrong types and large files before uploading, naming the file", async () => {
        const { user, input } = renderPicker();
        await user.upload(input, [
            new File(["x"], "notes.pdf", { type: "application/pdf" }),
            photo("huge.jpg", 11 * 1024 * 1024),
        ]);
        const alert = await screen.findByRole("alert");
        expect(alert).toHaveTextContent("notes.pdf: use a JPG, PNG or WebP photo");
        expect(alert).toHaveTextContent("huge.jpg: files can be up to 10 MB.");
        expect(uploadMock).not.toHaveBeenCalled();
    });

    it("stops at five, saying how many more fit", async () => {
        const { user, input } = renderPicker();
        await user.upload(
            input,
            Array.from({ length: 7 }, (_, i) => photo(`${i}.jpg`)),
        );
        expect(await screen.findByRole("alert")).toHaveTextContent("Only 5 more can be added");
        await waitFor(() => expect(latest).toHaveLength(5));
        expect(
            screen.queryByRole("button", { name: /Add photos or videos/ }),
        ).not.toBeInTheDocument();
    });

    it("explains a refused upload and keeps the rest", async () => {
        uploadMock.mockRejectedValueOnce(
            Object.assign(new Error("That file type is not allowed."), { name: "UploadError" }),
        );
        const { user, input } = renderPicker();
        await user.upload(input, [photo("bad.jpg"), photo("good.jpg")]);
        expect(await screen.findByRole("alert")).toHaveTextContent(
            "bad.jpg: That file type is not allowed.",
        );
        await waitFor(() => expect(latest).toHaveLength(1));
    });
});
