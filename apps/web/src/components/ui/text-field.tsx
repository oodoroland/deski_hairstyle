import { useId, type ComponentProps, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { FieldShell, describedBy } from "./field-shell";
import styles from "./text-field.module.css";

export type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
    label: string;
    icon?: LucideIcon;
    error?: string | undefined;
    hint?: string;
    /** Element rendered inside the right edge of the input, e.g. a toggle button. */
    trailing?: ReactNode;
};

export function TextField({
    label,
    icon: Icon,
    error,
    hint,
    trailing,
    className,
    ...inputProps
}: TextFieldProps) {
    const id = useId();
    const inputClassName = [
        styles.input,
        Icon ? styles.withIcon : "",
        trailing ? styles.withTrailing : "",
        className ?? "",
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <FieldShell id={id} label={label} error={error} hint={hint} required={inputProps.required}>
            <div className={styles.control}>
                {Icon && <Icon className={styles.icon} size={20} strokeWidth={1.75} aria-hidden />}
                <input
                    {...inputProps}
                    id={id}
                    className={inputClassName}
                    {...describedBy(id, error, hint)}
                />
                {trailing && <div className={styles.trailing}>{trailing}</div>}
            </div>
        </FieldShell>
    );
}
