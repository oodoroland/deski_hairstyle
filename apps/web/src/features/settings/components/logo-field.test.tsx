import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "@/test/render-with-query";
import type { Settings } from "../settings-schemas";
import { LogoField } from "./logo-field";

const uploadMock = vi.fn();
const setLogoMock = vi.fn();
vi.mock("@/lib/cloudinary-upload", () => ({
    uploadFile: (...args: unknown[]) => uploadMock(...args),
}));
vi.mock("../settings-api", () => ({
    setLogo: (...args: unknown[]) => setLogoMock(...args),
    removeLogo: vi.fn(),
}));

const settings = {
    name: "Deski Hairstyle",
    logoUrl: null,
    uploadsEnabled: true,
} as Settings;

const file = (name: string, type: string, bytes = 1000) =>
    new File([new Uint8Array(bytes)], name, { type });

function renderField(overrides: Partial<Settings> = {}) {
    const user = userEvent.setup({ applyAccept: false });
    renderWithQuery(<LogoField settings={{ ...settings, ...overrides }} />);
    return user;
}

beforeEach(() => {
    uploadMock
        .mockReset()
        .mockResolvedValue({ publicId: "deski/brand/x", version: 1, signature: "a".repeat(40) });
    setLogoMock
        .mockReset()
        .mockResolvedValue({ settings: { ...settings, logoUrl: "https://x/logo.png" } });
});

describe("LogoField", () => {
    it("uploads a chosen image and saves it as the logo", async () => {
        const user = renderField();
        const logo = file("logo.png", "image/png");
        await user.upload(screen.getByLabelText("Choose a logo file"), logo);
        await waitFor(() => expect(uploadMock).toHaveBeenCalledWith(logo, "logo"));
        await waitFor(() =>
            expect(setLogoMock).toHaveBeenCalledWith({
                publicId: "deski/brand/x",
                version: 1,
                signature: "a".repeat(40),
            }),
        );
    });

    it("refuses other file types and files over 2 MB before uploading", async () => {
        const user = renderField();
        const input = screen.getByLabelText("Choose a logo file");
        await user.upload(input, file("logo.gif", "image/gif"));
        expect(screen.getByRole("alert")).toHaveTextContent("Use a PNG, JPG or WebP image.");
        await user.upload(input, file("huge.png", "image/png", 3 * 1024 * 1024));
        expect(screen.getByRole("alert")).toHaveTextContent("2 MB or smaller");
        expect(uploadMock).not.toHaveBeenCalled();
    });

    it("explains that uploads are off until Cloudinary is set up", () => {
        renderField({ uploadsEnabled: false });
        expect(screen.getByRole("button", { name: "Upload logo" })).toBeDisabled();
        expect(screen.getByText(/Cloudinary keys/)).toBeInTheDocument();
    });
});
