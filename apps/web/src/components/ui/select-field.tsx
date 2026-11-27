import { useId, type ComponentProps } from "react";
import { FieldShell, describedBy } from "./field-shell";
import styles from "./text-field.module.css";

type SelectFieldProps = Omit<ComponentProps<"select">, "id"> & {
    label: string;
    error?: string | undefined;
    hint?: string;
};

export function SelectField({ label, error, hint, className, ...selectProps }: SelectFieldProps) {
    const id = useId();
    return (
        <FieldShell id={id} label={label} error={error} hint={hint}>
            <select
                {...selectProps}
                id={id}
                className={[styles.input, className ?? ""].join(" ")}
                {...describedBy(id, error, hint)}
            />
        </FieldShell>
    );
}
