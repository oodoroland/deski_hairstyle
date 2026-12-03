import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { addToBag, clearBag, MAX_LINES, removeFromBag, setQuantity, useBag } from "./bag-store";

const A = "4f1c2b9e-6a57-4f0e-9a43-0c1c0b7d8e11";
const B = "9b2d6e4a-1c3f-4b8a-8d7e-5f6a7b8c9d10";

beforeEach(() => {
    window.localStorage.clear();
    clearBag();
});

describe("bag", () => {
    it("adds, counts up, changes and removes versions", () => {
        const { result } = renderHook(() => useBag());
        act(() => {
            addToBag(A);
            addToBag(A);
            addToBag(B);
        });
        expect(result.current).toEqual([
            { variantId: A, quantity: 2 },
            { variantId: B, quantity: 1 },
        ]);
        act(() => setQuantity(B, 99));
        expect(result.current[1]?.quantity).toBe(10);
        act(() => removeFromBag(A));
        expect(result.current).toEqual([{ variantId: B, quantity: 10 }]);
    });

    it("survives a reload and ignores a damaged value", () => {
        act(() => void addToBag(A));
        expect(JSON.parse(window.localStorage.getItem("deski.bag")!)).toEqual([
            { variantId: A, quantity: 1 },
        ]);
        window.localStorage.setItem("deski.bag", "{not json");
        const { result } = renderHook(() => useBag());
        expect(result.current).toEqual([]);
    });

    it("holds at most twenty different versions", () => {
        for (let i = 0; i < MAX_LINES; i += 1) {
            expect(addToBag(crypto.randomUUID())).toBe(true);
        }
        expect(addToBag(A)).toBe(false);
    });
});
