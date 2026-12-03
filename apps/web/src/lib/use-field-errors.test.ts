import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { changedKeys, useFieldErrors } from "./use-field-errors";

describe("useFieldErrors", () => {
    it("clears the edited field, related fields and the form message only", () => {
        const { result } = renderHook(() => useFieldErrors());
        act(() =>
            result.current.setErrors({
                name: "Name is required.",
                price: "Price is required.",
                compareAtPrice: "Must be higher.",
                form: "Server said no.",
            }),
        );
        act(() => result.current.clear("price"));
        expect(result.current.errors).toEqual({ name: "Name is required." });
    });

    it("keeps the same object when nothing needs clearing", () => {
        const { result } = renderHook(() => useFieldErrors());
        const before = result.current.errors;
        act(() => result.current.clear("name"));
        expect(result.current.errors).toBe(before);
    });

    it("lists changed keys", () => {
        expect(changedKeys({ a: "1", b: [1] }, { a: "2", b: [1] })).toEqual(["a", "b"]);
        const list = [1];
        expect(changedKeys({ a: "1", b: list }, { a: "1", b: list })).toEqual([]);
    });
});
