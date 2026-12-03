import type { CSSProperties } from "react";
import styles from "./skeleton.module.css";

type SkeletonProps = {
    width?: CSSProperties["width"];
    height?: CSSProperties["height"];
    round?: boolean;
};

/** Placeholder block for content whose layout is known. Hidden from screen readers. */
export function Skeleton({ width = "100%", height = 16, round = false }: SkeletonProps) {
    return (
        <span
            className={`${styles.skeleton} ${round ? styles.round : ""}`}
            style={{ width, height }}
            aria-hidden
        />
    );
}

type SkeletonRowsProps = {
    columns: number;
    rows?: number;
    /** Announced once for the whole table, e.g. "Loading products". */
    label: string;
    /** Match the real row height so the page does not jump when data arrives. */
    rowHeight?: number;
};

/**
 * Table body rows for a first load. The real header stays in place, so the
 * page does not jump when data arrives.
 */
export function SkeletonRows({ columns, rows = 5, label, rowHeight }: SkeletonRowsProps) {
    return (
        <>
            {Array.from({ length: rows }, (_, row) => (
                <tr key={row} aria-hidden style={rowHeight ? { height: rowHeight } : undefined}>
                    {Array.from({ length: columns }, (_, column) => (
                        <td key={column}>
                            <Skeleton width={column === 0 ? "70%" : "55%"} />
                        </td>
                    ))}
                </tr>
            ))}
            <tr className="visually-hidden">
                <td colSpan={columns}>{label}…</td>
            </tr>
        </>
    );
}
