"use client";

import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import type { VariantOption } from "../catalogue-schemas";
import styles from "./options-editor.module.css";

/** Mirrors the API cap (apps/api catalogue-schemas.ts). */
const MAX_OPTIONS = 5;

type OptionsEditorProps = {
    options: VariantOption[];
    onChange: (options: VariantOption[]) => void;
    error?: string | undefined;
};

/** Ordered name/value rows, e.g. Length → 16 inch. Blank rows are ignored on save. */
export function OptionsEditor({ options, onChange, error }: OptionsEditorProps) {
    const update = (index: number, patch: Partial<VariantOption>) =>
        onChange(options.map((option, i) => (i === index ? { ...option, ...patch } : option)));

    return (
        <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>Options</legend>
            <p className={styles.hint}>
                Leave empty for a product with a single version. Example: Length → 16 inch.
            </p>
            {options.map((option, index) => (
                <div key={index} className={styles.row}>
                    <TextField
                        label={`Option ${index + 1} name`}
                        value={option.name}
                        onChange={(event) => update(index, { name: event.target.value })}
                        maxLength={40}
                        placeholder="Length"
                    />
                    <TextField
                        label={`Option ${index + 1} value`}
                        value={option.value}
                        onChange={(event) => update(index, { value: event.target.value })}
                        maxLength={80}
                        placeholder="16 inch"
                    />
                    <Button
                        variant="secondary"
                        icon={X}
                        aria-label={`Remove option ${index + 1}`}
                        onClick={() => onChange(options.filter((_, i) => i !== index))}
                    />
                </div>
            ))}
            {error && (
                <p role="alert" className={styles.error}>
                    {error}
                </p>
            )}
            {options.length < MAX_OPTIONS && (
                <div>
                    <Button
                        variant="secondary"
                        icon={Plus}
                        onClick={() => onChange([...options, { name: "", value: "" }])}
                    >
                        Add option
                    </Button>
                </div>
            )}
        </fieldset>
    );
}
