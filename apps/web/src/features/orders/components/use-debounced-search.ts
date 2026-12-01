"use client";

import { useEffect, useState } from "react";

const SEARCH_DELAY_MS = 300;

/** A search box's text, and the trimmed query applied after a short pause in typing. */
export function useDebouncedSearch() {
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    useEffect(() => {
        const timer = setTimeout(() => setQuery(search.trim()), SEARCH_DELAY_MS);
        return () => clearTimeout(timer);
    }, [search]);
    return { search, setSearch, query };
}
