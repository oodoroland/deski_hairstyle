"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ProductFilters } from "../catalogue-api";
import { STOCK_STATUSES, type StockStatus } from "../catalogue-schemas";

const DEFAULTS: ProductFilters = {
    page: 1,
    q: "",
    categoryId: "",
    status: "",
    sort: "updated",
    dir: "desc",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** URL to filters. Anything unknown or malformed falls back to the default, never errors. */
export function filtersFromParams(params: URLSearchParams): ProductFilters {
    const page = Number(params.get("page"));
    const status = params.get("status") ?? "";
    const categoryId = params.get("category") ?? "";
    const sort = params.get("sort");
    const dir = params.get("dir");
    return {
        page: Number.isInteger(page) && page >= 1 ? page : DEFAULTS.page,
        q: (params.get("q") ?? "").slice(0, 120),
        categoryId: UUID.test(categoryId) ? categoryId : "",
        status: (STOCK_STATUSES as readonly string[]).includes(status)
            ? (status as StockStatus)
            : "",
        sort: sort === "name" ? "name" : "updated",
        dir: dir === "asc" ? "asc" : "desc",
    };
}

/** Filters to URL, leaving out defaults so links stay short. */
export function paramsFromFilters(filters: ProductFilters): URLSearchParams {
    const params = new URLSearchParams();
    if (filters.page !== DEFAULTS.page) params.set("page", String(filters.page));
    if (filters.q) params.set("q", filters.q);
    if (filters.categoryId) params.set("category", filters.categoryId);
    if (filters.status) params.set("status", filters.status);
    if (filters.sort !== DEFAULTS.sort) params.set("sort", filters.sort);
    if (filters.dir !== DEFAULTS.dir) params.set("dir", filters.dir);
    return params;
}

/**
 * Product list filters live in the URL, so refresh, back and shared links keep
 * the same view. Changing anything but the page returns to page 1.
 */
export function useProductFilters() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const filters = useMemo(
        () => filtersFromParams(new URLSearchParams(searchParams.toString())),
        [searchParams],
    );

    // The last filters asked for. URL updates land a moment later, so two quick
    // changes (the search pause ending as a filter is picked) must build on each
    // other, not on the URL as it was: otherwise the second drops the first.
    const latest = useRef(filters);
    useEffect(() => {
        latest.current = filters;
    }, [filters]);

    const setFilters = useCallback(
        (patch: Partial<ProductFilters>) => {
            const next = { ...latest.current, ...patch, page: patch.page ?? 1 };
            latest.current = next;
            const query = paramsFromFilters(next).toString();
            router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
        },
        [pathname, router],
    );

    return { filters, setFilters };
}
