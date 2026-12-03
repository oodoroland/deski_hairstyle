"use client";

import styles from "./orders.module.css";

type ChoiceChipsProps<T extends string> = {
    name: string;
    /** The question the chips answer, read by screen readers. */
    label: string;
    options: readonly T[];
    labels: Record<T, string>;
    value: T;
    onChange: (value: T) => void;
    /** Layout override, e.g. equal columns in a narrow card. */
    className?: string;
};

/** One choice as a row of chips, one tap each (a native radio group underneath). */
export function ChoiceChips<T extends string>(props: ChoiceChipsProps<T>) {
    return (
        <div
            role="radiogroup"
            aria-label={props.label}
            className={`${styles.sources} ${props.className ?? ""}`}
        >
            {props.options.map((option) => (
                <label key={option} className={styles.source}>
                    <input
                        type="radio"
                        name={props.name}
                        checked={props.value === option}
                        onChange={() => props.onChange(option)}
                        className="visually-hidden"
                    />
                    {props.labels[option]}
                </label>
            ))}
        </div>
    );
}
