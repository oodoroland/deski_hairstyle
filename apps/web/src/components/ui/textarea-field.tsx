import { useId, type ComponentProps } from "react";
import { FieldShell, describedBy } from "./field-shell";
import styles from "./text-field.module.css";

type TextAreaFieldProps = Omit<ComponentProps<"textarea">, "id"> & {
    label: string;
    error?: string | undefined;
    hint?: string;
    /** With `maxLength` and a string `value`: shows "93 / 1000" under the field. */
    showCount?: boolean;
};

export function TextAreaField({
    label,
    error,
    hint,
    showCount = false,
    className,
    ...props
}: TextAreaFieldProps) {
    const id = useId();
    const count =
        showCount && props.maxLength !== undefined && typeof props.value === "string" ? (
            <p className={styles.counter} aria-live="polite">
                {props.value.length} / {props.maxLength}
            </p>
        ) : null;

    return (
        <FieldShell
            id={id}
            label={label}
            error={error}
            hint={hint}
            required={props.required}
            footer={count}
        >
            <textarea
                {...props}
                id={id}
                className={[styles.input, className ?? ""].join(" ")}
                {...describedBy(id, error, hint)}
            />
        </FieldShell>
    );
}
