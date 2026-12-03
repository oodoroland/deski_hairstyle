"use client";

import type { Style, StyleVariant } from "../shop-schemas";
import { valueOf, variantFor } from "../variant-choice";
import styles from "./option-picker.module.css";

type OptionPickerProps = {
    hairStyle: Style;
    selected: StyleVariant;
    onSelect: (variant: StyleVariant) => void;
};

/** One row of chips per option (Length, Texture...). Sold-out choices stay tappable, marked. */
export function OptionPicker({ hairStyle, selected, onSelect }: OptionPickerProps) {
    return hairStyle.options.map((option) => {
        const chosen = valueOf(selected, option.name);
        return (
            <fieldset key={option.name} className={styles.option}>
                <legend className={styles.optionLegend}>
                    {option.name}
                    {chosen && <span className={styles.optionValue}>{chosen}</span>}
                </legend>
                <div className={styles.chips}>
                    {option.values.map((value) => {
                        const target = variantFor(hairStyle.variants, selected, option.name, value);
                        if (!target) return null;
                        const soldOut = !target.inStock;
                        return (
                            <label
                                key={value}
                                className={styles.chip}
                                data-sold-out={soldOut || undefined}
                            >
                                <input
                                    type="radio"
                                    name={`option-${option.name}`}
                                    className="visually-hidden"
                                    checked={chosen === value}
                                    onChange={() => onSelect(target)}
                                />
                                {value}
                                {soldOut && <span className="visually-hidden"> (sold out)</span>}
                            </label>
                        );
                    })}
                </div>
            </fieldset>
        );
    });
}
