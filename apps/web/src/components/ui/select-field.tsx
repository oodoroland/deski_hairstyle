import { useId, type ComponentProps } from "react";
import { ChevronDown } from "lucide-react";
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
        <FieldShell id={id} label={label} error={error} hint={hint} required={selectProps.required}>
            <div className={styles.control}>
                <select
                    {...selectProps}
                    id={id}
                    className={[styles.input, styles.select, className ?? ""].join(" ")}
                    {...describedBy(id, error, hint)}
                />
                <ChevronDown size={20} aria-hidden className={styles.selectIcon} />
            </div>
        </FieldShell>
    );
}
