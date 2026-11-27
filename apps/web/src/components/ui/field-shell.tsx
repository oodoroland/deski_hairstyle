import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import styles from "./text-field.module.css";

type FieldShellProps = {
    id: string;
    label: string;
    error?: string | undefined;
    hint?: string | undefined;
    children: ReactNode;
};

/** Label, control and error/hint text, shared by every form field. */
export function FieldShell({ id, label, error, hint, children }: FieldShellProps) {
    return (
        <div className={styles.field}>
            <label htmlFor={id} className={styles.label}>
                {label}
            </label>
            {children}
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
