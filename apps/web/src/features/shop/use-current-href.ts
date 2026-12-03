"use client";

import { usePathname, useSearchParams } from "next/navigation";

/**
 * The page's path and query, e.g. "/styles?category=bob", to mark the link
 * to the current page. Reading the query needs a Suspense boundary above it.
 */
export function useCurrentHref(): string {
    const pathname = usePathname();
    const search = useSearchParams().toString();
    return search ? `${pathname}?${search}` : pathname;
}
