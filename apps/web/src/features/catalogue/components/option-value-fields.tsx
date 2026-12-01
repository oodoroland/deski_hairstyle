"use client";

import { useState } from "react";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import type { OptionDefinition, VariantOption } from "../catalogue-schemas";
import styles from "./catalogue.module.css";

const NEW_VALUE = "__new__";

type OptionValueFieldsProps = {
    /** The product's options: every variant has a value for each. */
    definitions: OptionDefinition[];
    options: VariantOption[];
    onChange: (options: VariantOption[]) => void;
    error?: string | undefined;
};

/**
 * One dropdown per product option with the values it already has, plus "New
 * value…" for a value no version has yet (e.g. a new length).
 */
export function OptionValueFields({
    definitions,
    options,
    onChange,
    error,
}: OptionValueFieldsProps) {
    const valueOf = (name: string) => options.find((option) => option.name === name)?.value ?? "";
    // Opens on "New value" when the current value is not one of the known ones.
    const [typing, setTyping] = useState<string[]>(() =>
        definitions
            .filter((d) => valueOf(d.name) && !d.values.includes(valueOf(d.name)))
            .map((d) => d.name),
    );

    const setValue = (name: string, value: string) =>
        onChange(
            definitions.map((d) => ({
                name: d.name,
                value: d.name === name ? value : valueOf(d.name),
            })),
        );

    return (
        <div className={styles.stack}>
            <div className={styles.grid}>
                {definitions.map((definition) => {
                    const isTyping = typing.includes(definition.name);
                    return (
                        <div key={definition.name} className={styles.stack}>
                            <SelectField
                                label={definition.name}
                                value={isTyping ? NEW_VALUE : valueOf(definition.name)}
                                onChange={(event) => {
                                    const picked = event.target.value;
                                    const isNew = picked === NEW_VALUE;
                                    setTyping((current) =>
                                        isNew
                                            ? [...current, definition.name]
                                            : current.filter((name) => name !== definition.name),
                                    );
                                    setValue(definition.name, isNew ? "" : picked);
                                }}
                                required
                            >
                                <option value="">Choose…</option>
                                {definition.values.map((value) => (
                                    <option key={value} value={value}>
                                        {value}
                                    </option>
                                ))}
                                <option value={NEW_VALUE}>New value…</option>
                            </SelectField>
                            {isTyping && (
                                <TextField
                                    label={`New ${definition.name}`}
                                    value={valueOf(definition.name)}
                                    onChange={(event) =>
                                        setValue(definition.name, event.target.value)
                                    }
                                    maxLength={80}
                                    autoFocus
                                />
                            )}
                        </div>
                    );
                })}
            </div>
            {error && <p className={styles.fieldError}>{error}</p>}
        </div>
    );
}
