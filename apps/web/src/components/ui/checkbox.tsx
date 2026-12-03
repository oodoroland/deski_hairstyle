import type { ComponentProps } from "react";
import styles from "./checkbox.module.css";

type CheckboxProps = Omit<ComponentProps<"input">, "type"> & { label: string };

/** Native checkbox: keyboard, screen-reader and form behaviour come for free. */
export function Checkbox({ label, className, ...inputProps }: CheckboxProps) {
    return (
        <label className={[styles.checkbox, className ?? ""].filter(Boolean).join(" ")}>
            <input {...inputProps} type="checkbox" className={styles.input} />
            {label}
        </label>
    );
}
