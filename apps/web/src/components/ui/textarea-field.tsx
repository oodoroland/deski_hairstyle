import { useId, type ComponentProps } from "react";
import { FieldShell, describedBy } from "./field-shell";
import styles from "./text-field.module.css";

type TextAreaFieldProps = Omit<ComponentProps<"textarea">, "id"> & {
    label: string;
    error?: string | undefined;
    hint?: string;
};

export function TextAreaField({ label, error, hint, className, ...props }: TextAreaFieldProps) {
    const id = useId();
    return (
        <FieldShell id={id} label={label} error={error} hint={hint}>
            <textarea
                {...props}
                id={id}
                className={[styles.input, className ?? ""].join(" ")}
                {...describedBy(id, error, hint)}
            />
        </FieldShell>
    );
}
