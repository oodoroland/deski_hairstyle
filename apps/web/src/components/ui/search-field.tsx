import { Search } from "lucide-react";
import styles from "./search-field.module.css";

type SearchFieldProps = {
    value: string;
    onChange: (value: string) => void;
    /** Read by screen readers; the placeholder shows what can be searched. */
    label: string;
    placeholder?: string;
    maxLength?: number;
    className?: string;
};

/** The one search box used across the dashboard: icon, hidden label, native clear button. */
export function SearchField({
    value,
    onChange,
    label,
    placeholder,
    maxLength = 120,
    className,
}: SearchFieldProps) {
    return (
        <label className={[styles.box, className ?? ""].filter(Boolean).join(" ")}>
            <span className="visually-hidden">{label}</span>
            <Search size={20} strokeWidth={1.75} aria-hidden className={styles.icon} />
            <input
                type="search"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                maxLength={maxLength}
                className={styles.input}
            />
        </label>
    );
}
