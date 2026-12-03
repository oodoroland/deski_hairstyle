import { useEffect, useState, type RefObject } from "react";

type RowScroll = { canBack: boolean; canForward: boolean; scrollBy: (direction: -1 | 1) => void };

/**
 * Whether a sideways row has more to show on either side, and a way to page
 * through it. A new `contents` (the row's items) checks again.
 */
export function useRowScroll(ref: RefObject<HTMLElement | null>, contents: unknown): RowScroll {
    const [edges, setEdges] = useState({ canBack: false, canForward: false });

    useEffect(() => {
        const row = ref.current;
        if (!row) {
            setEdges({ canBack: false, canForward: false });
            return;
        }
        const update = () => {
            // A pixel of slack: scroll positions are fractional on zoomed screens.
            const canBack = row.scrollLeft > 1;
            const canForward = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
            setEdges((current) =>
                current.canBack === canBack && current.canForward === canForward
                    ? current
                    : { canBack, canForward },
            );
        };
        update();
        row.addEventListener("scroll", update, { passive: true });
        const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
        observer?.observe(row);
        return () => {
            row.removeEventListener("scroll", update);
            observer?.disconnect();
        };
    }, [ref, contents]);

    const scrollBy = (direction: -1 | 1) => {
        const row = ref.current;
        if (!row) return;
        const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        row.scrollBy({
            left: direction * row.clientWidth * 0.8,
            behavior: smooth ? "smooth" : "auto",
        });
    };

    return { ...edges, scrollBy };
}
