import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MAX_SAVED, removeSaved, toggleSaved, useSaved } from "./saved-store";

const style = (slug: string) => ({ slug, name: slug, imageUrl: null });

beforeEach(() => {
    window.localStorage.clear();
});

describe("saved styles", () => {
    it("saves newest first, unsaves on a second tap, and removes", () => {
        const { result } = renderHook(() => useSaved());
        act(() => {
            toggleSaved(style("wave"));
            toggleSaved(style("bob"));
        });
        expect(result.current.map((s) => s.slug)).toEqual(["bob", "wave"]);
        act(() => toggleSaved(style("bob")));
        expect(result.current.map((s) => s.slug)).toEqual(["wave"]);
        act(() => removeSaved("wave"));
        expect(result.current).toEqual([]);
    });

    it("keeps at most the newest 50, and reads a damaged value as empty", () => {
        const { result } = renderHook(() => useSaved());
        act(() => {
            for (let i = 0; i <= MAX_SAVED; i++) toggleSaved(style(`s${i}`));
        });
        expect(result.current).toHaveLength(MAX_SAVED);
        expect(result.current[0]?.slug).toBe(`s${MAX_SAVED}`);
        act(() => {
            window.localStorage.setItem("deski.saved", "{not json");
            window.dispatchEvent(new StorageEvent("storage", { key: "deski.saved" }));
        });
        expect(result.current).toEqual([]);
    });
});
