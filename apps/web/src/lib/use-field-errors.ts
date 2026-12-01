"use client";

import { useCallback, useState } from "react";

export type FieldErrors = Partial<Record<string, string>>;

/** Clearing a field also clears these (rules that involve both fields). */
const RELATED: Record<string, string[]> = { price: ["compareAtPrice"] };

/**
 * Form errors that go away as soon as the user changes the field they belong
 * to, instead of waiting for the next save. Any edit also clears the
 * form-level message, which no longer describes what is on screen.
 */
export function useFieldErrors<E extends FieldErrors = FieldErrors>() {
    const [errors, setErrors] = useState<E>({} as E);

    const clear = useCallback((...fields: string[]) => {
        const keys = [...fields, ...fields.flatMap((field) => RELATED[field] ?? []), "form"];
        setErrors((current) => {
            if (!keys.some((key) => current[key])) return current;
            const next = { ...current };
            for (const key of keys) delete next[key];
            return next;
        });
    }, []);

    return { errors, setErrors, clear };
}

/** Names of the keys whose values differ, for forms that update a whole object at once. */
export function changedKeys<T extends object>(before: T, after: T): string[] {
    return (Object.keys(after) as (keyof T)[])
        .filter((key) => !Object.is(before[key], after[key]))
        .map(String);
}
