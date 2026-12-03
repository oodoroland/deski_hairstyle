"use client";

import { useEffect, useRef } from "react";

/** Brings an element into view once, when it first appears (e.g. a form opened below a list). */
export function useScrollIntoView<T extends HTMLElement>() {
    const ref = useRef<T>(null);
    useEffect(() => {
        // Optional: jsdom has no scrollIntoView.
        ref.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    }, []);
    return ref;
}
