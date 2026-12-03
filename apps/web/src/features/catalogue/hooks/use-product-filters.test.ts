import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { filtersFromParams, paramsFromFilters, useProductFilters } from "./use-product-filters";

const CATEGORY = "0b6e4d3a-1c2f-4a5b-8c7d-9e0f1a2b3c4d";

describe("product filters in the URL", () => {
    it("round-trips non-default values and omits defaults", () => {
        const params = new URLSearchParams(
            `page=3&q=curly&category=${CATEGORY}&status=low&sort=name&dir=asc`,
        );
        const filters = filtersFromParams(params);
        expect(filters).toEqual({
            page: 3,
            q: "curly",
            categoryId: CATEGORY,
            status: "low",
            sort: "name",
            dir: "asc",
        });
        expect(paramsFromFilters(filters).toString()).toBe(params.toString());
        expect(paramsFromFilters(filtersFromParams(new URLSearchParams())).toString()).toBe("");
    });

    it("ignores malformed values", () => {
        expect(
            filtersFromParams(
                new URLSearchParams("page=-2&category=1;drop&status=maybe&sort=price&dir=up"),
            ),
        ).toEqual({ page: 1, q: "", categoryId: "", status: "", sort: "updated", dir: "desc" });
    });
});

// The URL never catches up here, as when two changes come before Next updates it.
const replace = vi.fn();
vi.mock("next/navigation", () => ({
    useRouter: () => ({ replace }),
    usePathname: () => "/dashboard/products",
    useSearchParams: () => new URLSearchParams(),
}));

describe("useProductFilters", () => {
    it("keeps a search when a filter is picked before the URL updates", () => {
        const { result } = renderHook(() => useProductFilters());
        act(() => result.current.setFilters({ q: "curly" }));
        act(() => result.current.setFilters({ status: "low" }));
        expect(replace).toHaveBeenLastCalledWith("/dashboard/products?q=curly&status=low", {
            scroll: false,
        });
    });
});
