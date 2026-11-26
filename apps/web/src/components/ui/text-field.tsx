import { useId, type ComponentProps, type ReactNode } from "react";
import { CircleAlert, type LucideIcon } from "lucide-react";
import styles from "./text-field.module.css";

export type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
    label: string;
    icon?: LucideIcon;
    error?: string;
    /** Element rendered inside the right edge of the input, e.g. a toggle button. */
    trailing?: ReactNode;
};

export function TextField({
    label,
    icon: Icon,
    error,
    trailing,
    className,
    ...inputProps
}: TextFieldProps) {
    const id = useId();
    const errorId = `${id}-error`;
    const inputClassName = [styles.input, trailing ? styles.withTrailing : "", className ?? ""]
        .filter(Boolean)
        .join(" ");

    return (
        <div className={styles.field}>
            <label htmlFor={id} className={styles.label}>
                {label}
            </label>
            <div className={styles.control}>
                {Icon && <Icon className={styles.icon} size={20} strokeWidth={1.75} aria-hidden />}
                <input
                    {...inputProps}
                    id={id}
                    className={inputClassName}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                />
                {trailing && <div className={styles.trailing}>{trailing}</div>}
            </div>
            {error && (
                <p id={errorId} className={styles.error}>
                    <CircleAlert size={16} aria-hidden />
                    {error}
                </p>
            )}
        </div>
    );
}
