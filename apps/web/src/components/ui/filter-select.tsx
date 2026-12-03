import { ChevronDown } from "lucide-react";
import styles from "./filter-select.module.css";

export type FilterOption<T extends string> = { value: T; label: string };

type FilterSelectProps<T extends string> = {
    /** What the list is filtered by, read by screen readers ("Category", "Payment"). */
    label: string;
    value: T;
    /** The first option is usually "All …" with value "". */
    options: readonly FilterOption<T>[];
    onChange: (value: T) => void;
    className?: string;
};

/**
 * A list-toolbar dropdown: one native select, the same look on every page.
 * Named with aria-label, so its name is exactly `label` (a wrapping <label>
 * would also read out the chosen option).
 */
export function FilterSelect<T extends string>({
    label,
    value,
    options,
    onChange,
    className,
}: FilterSelectProps<T>) {
    return (
        <div className={`${styles.box} ${className ?? ""}`}>
            <select
                aria-label={label}
                value={value}
                onChange={(event) => onChange(event.target.value as T)}
                className={styles.select}
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            <ChevronDown size={20} aria-hidden className={styles.icon} />
        </div>
    );
}
