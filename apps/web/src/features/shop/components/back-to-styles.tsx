"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { openedFromGrid } from "../grid-return";
import { filterQuery, type StyleFilter } from "../style-filter";
import styles from "./back-to-styles.module.css";

/**
 * Back to the grid the style was opened from. Going back in history keeps
 * the grid where the shopper left it; a shared link opens the grid instead.
 */
export function BackToStyles({ filter, label }: { filter: StyleFilter; label: string }) {
    const router = useRouter();
    const query = filterQuery(filter);

    return (
        <Link
            href={`/styles${query}`}
            className={styles.back}
            onClick={(event) => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
                if (!openedFromGrid(query)) return;
                event.preventDefault();
                router.back();
            }}
        >
            <ChevronLeft size={18} aria-hidden />
            {label}
        </Link>
    );
}
