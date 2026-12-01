"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { ChevronDown, X } from "lucide-react";
import styles from "./tag-input.module.css";

type TagInputProps = {
    label: string;
    values: string[];
    onChange: (values: string[]) => void;
    max: number;
    maxLength: number;
    placeholder: string;
    hint?: string;
    error?: string | undefined;
    /** Offered while typing (native datalist); shows a chevron like a select. */
    suggestions?: string[];
};

/**
 * Removable chips followed by a text box. Enter or comma adds what was typed;
 * Backspace in an empty box removes the last chip. Duplicates (any case) are ignored.
 */
export function TagInput(props: TagInputProps) {
    const { label, values, onChange, max, maxLength, placeholder, hint, error, suggestions } =
        props;
    const id = useId();
    const [draft, setDraft] = useState("");
    const isFull = values.length >= max;
    const has = (value: string) => values.some((v) => v.toLowerCase() === value.toLowerCase());

    function add(raw: string) {
        const value = raw.trim().slice(0, maxLength);
        setDraft("");
        if (value && !isFull && !has(value)) onChange([...values, value]);
    }

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            add(draft);
        } else if (event.key === "Backspace" && draft === "" && values.length > 0) {
            onChange(values.slice(0, -1));
        }
    }

    const listId = suggestions ? `${id}-suggestions` : undefined;
    const message = error ?? hint;

    return (
        <div className={styles.field}>
            <label htmlFor={id} className={styles.label}>
                {label}
            </label>

            {/* Chips flow first and wrap; the input box takes the rest of the last row. */}
            <div className={styles.row}>
                {values.map((value) => (
                    <span key={value} className={styles.chip}>
                        {value}
                        <button
                            type="button"
                            className={styles.remove}
                            onClick={() => onChange(values.filter((v) => v !== value))}
                            aria-label={`Remove ${value}`}
                        >
                            <X size={14} aria-hidden />
                        </button>
                    </span>
                ))}
                <div className={styles.box} data-invalid={error ? true : undefined}>
                    <input
                        id={id}
                        value={draft}
                        onChange={(event) => {
                            const next = event.target.value;
                            // Picking a datalist suggestion fills the box with an exact match: add it.
                            if (suggestions?.includes(next)) add(next);
                            else setDraft(next);
                        }}
                        onKeyDown={handleKeyDown}
                        onBlur={() => add(draft)}
                        disabled={isFull}
                        maxLength={maxLength}
                        placeholder={isFull ? `Up to ${max}` : placeholder}
                        className={styles.input}
                        list={listId}
                        aria-describedby={message ? `${id}-message` : undefined}
                        aria-invalid={error ? true : undefined}
                    />
                    {/* {suggestions && (
                        <ChevronDown size={20} aria-hidden className={styles.chevron} />
                    )} */}
                </div>
            </div>
            {suggestions && (
                <datalist id={listId}>
                    {suggestions
                        .filter((s) => !has(s))
                        .map((s) => (
                            <option key={s} value={s} />
                        ))}
                </datalist>
            )}
            {message && (
                <p id={`${id}-message`} className={error ? styles.error : styles.hint}>
                    {message}
                </p>
            )}
        </div>
    );
}
