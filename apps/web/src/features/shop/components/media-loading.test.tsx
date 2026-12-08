import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StyleMedia } from "../shop-schemas";
import { MediaList } from "./media-list";
import { StyleStage } from "./style-stage";

vi.mock("./stage-actions", () => ({ StageActions: () => null }));

const photo = (id: string): StyleMedia => ({
    id,
    kind: "IMAGE",
    label: `Photo ${id}`,
    url: `https://img.test/${id}.jpg`,
    posterUrl: null,
    cardUrl: `https://img.test/${id}-card.jpg`,
    width: 1080,
    height: 1350,
    durationSec: null,
});

beforeEach(() => {
    vi.stubGlobal(
        "IntersectionObserver",
        class {
            observe() {}
            disconnect() {}
        },
    );
    vi.stubGlobal("matchMedia", (media: string) => ({
        matches: false,
        media,
        addEventListener() {},
        removeEventListener() {},
    }));
});

describe("media loading", () => {
    it("marks each tile's photo once it has loaded", () => {
        const { container } = render(
            <MediaList media={[photo("a"), photo("b")]} activeIndex={0} onChoose={() => {}} />,
        );
        const [first, second] = container.querySelectorAll("img");
        expect(first).not.toHaveAttribute("data-loaded");
        fireEvent.load(first!);
        expect(first).toHaveAttribute("data-loaded");
        expect(second).not.toHaveAttribute("data-loaded");
    });

    it("shows a spinner on the stage until the photo arrives", () => {
        render(
            <StyleStage
                hairStyle={{ slug: "bob", name: "Bob", media: [photo("a")] } as never}
                card={undefined}
                mediaIndex={0}
                position={null}
                onPrev={null}
                onNext={null}
            />,
        );
        expect(screen.getByRole("status")).toHaveTextContent("Loading");
        fireEvent.load(screen.getByRole("img", { name: "Bob: Photo a" }));
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });
});
