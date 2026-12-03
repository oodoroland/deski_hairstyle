import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import styles from "./text-field.module.css";

type FieldShellProps = {
    id: string;
    label: string;
    error?: string | undefined;
    hint?: string | undefined;
    /** Shows a "*" after the label. The control itself carries `required` for assistive tech. */
    required?: boolean | undefined;
    /** Shown after the control, e.g. a character counter. */
    footer?: ReactNode;
    children: ReactNode;
};

/** Label, control and error/hint text, shared by every form field. */
export function FieldShell({
    id,
    label,
    error,
    hint,
    required,
    footer,
    children,
}: FieldShellProps) {
    return (
        <div className={styles.field}>
            {/* The mark sits outside <label> so the field's name stays exactly its label. */}
            <div className={styles.labelRow}>
                <label htmlFor={id} className={styles.label}>
                    {label}
                </label>
                {required && (
                    <span className={styles.required} aria-hidden>
                        *
                    </span>
                )}
            </div>
            {children}
            {footer}
            {error ? (
                <p id={`${id}-error`} className={styles.error}>
                    <CircleAlert size={16} aria-hidden />
                    {error}
                </p>
            ) : (
                hint && (
                    <p id={`${id}-hint`} className={styles.hint}>
                        {hint}
                    </p>
                )
            )}
        </div>
    );
}

/** aria attributes linking a control to its error or hint. */
export function describedBy(id: string, error?: string, hint?: string) {
    return {
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
    } as const;
}
