import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import styles from "./sort-header.module.css";

type SortHeaderProps<K extends string> = {
    sortKey: K;
    label: string;
    current: { sort: K; dir: "asc" | "desc" };
    onSort: (sort: K, dir: "asc" | "desc") => void;
    /** First click sorts this way: "asc" for names (A to Z), "desc" for numbers and dates. */
    firstDir?: "asc" | "desc";
    className?: string;
};

/**
 * A table heading that sorts by its column. Clicking the active column flips
 * the direction; another column starts with its natural order.
 */
export function SortHeader<K extends string>(props: SortHeaderProps<K>) {
    const { sortKey, label, current, onSort, firstDir = "desc", className } = props;
    const active = current.sort === sortKey;
    const Icon = !active ? ArrowUpDown : current.dir === "asc" ? ArrowUp : ArrowDown;
    const flipped = current.dir === "asc" ? "desc" : "asc";
    return (
        <th
            scope="col"
            className={className}
            aria-sort={active ? (current.dir === "asc" ? "ascending" : "descending") : undefined}
        >
            <button
                type="button"
                className={styles.button}
                onClick={() => onSort(sortKey, active ? flipped : firstDir)}
            >
                {label}
                <Icon size={16} aria-hidden className={active ? undefined : styles.idle} />
            </button>
        </th>
    );
}
