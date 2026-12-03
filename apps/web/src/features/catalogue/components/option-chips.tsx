"use client";

import styles from "./product-form.module.css";

type OptionChipsProps = {
    name: string;
    label: string;
    values: readonly string[];
    selected: readonly string[];
    onChange: (selected: string[]) => void;
};

/** Pick any number of values; each one becomes its own variant. Pressing again unpicks it. */
export function OptionChips({ name, label, values, selected, onChange }: OptionChipsProps) {
    return (
        <div role="group" aria-label={name} className={styles.chipGroup}>
            <p className={styles.chipLabel}>{label}</p>
            <div className={styles.chips}>
                {values.map((value) => {
                    const isSelected = selected.includes(value);
                    return (
                        <button
                            key={value}
                            type="button"
                            className={styles.chip}
                            aria-pressed={isSelected}
                            onClick={() =>
                                onChange(
                                    isSelected
                                        ? selected.filter((v) => v !== value)
                                        : [...selected, value],
                                )
                            }
                        >
                            {value}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
