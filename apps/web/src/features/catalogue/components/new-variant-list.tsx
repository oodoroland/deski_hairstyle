"use client";

import { useId } from "react";
import { RotateCcw, X } from "lucide-react";
import type { VariantFormValues } from "../catalogue-schemas";
import type { FormErrors } from "../form-errors";
import { rowValues, type NewVariantRow, type VariantEdit } from "../new-variants";
import { splitShared, versionLabel, type OptionGroup } from "../variant-combinations";
import field from "@/components/ui/text-field.module.css";
import styles from "./new-variant-list.module.css";

type NewVariantListProps = {
    /** The options the rows were made from, to label rows and show shared values once. */
    groups: OptionGroup[];
    rows: NewVariantRow[];
    edits: Record<string, VariantEdit>;
    /** Details step values: every row starts from these prices. */
    base: VariantFormValues;
    defaultIndex: number;
    removedCount: number;
    errors: FormErrors;
    onEdit: (key: string, index: number, patch: VariantEdit) => void;
    onRemove: (key: string) => void;
    onRestore: () => void;
    onDefault: (key: string) => void;
};

const COLUMNS = [
    { field: "price", label: "Price (₦)", inputMode: "decimal" },
    { field: "compareAtPrice", label: "Old price (₦)", inputMode: "decimal" },
    { field: "openingStock", label: "Stock", inputMode: "numeric" },
] as const;

/**
 * One row per combination picked above. Prices start from the Details step, so
 * only what differs needs typing. SKUs are generated on save.
 */
export function NewVariantList(props: NewVariantListProps) {
    const { rows, edits, base, defaultIndex, errors } = props;
    const id = useId();
    const { shared, varying } = splitShared(props.groups);
    const varyingNames = varying.map((group) => group.name);

    return (
        <section className={styles.card} aria-labelledby={`${id}-title`}>
            <header className={styles.header}>
                <h2 id={`${id}-title`} className={styles.title}>
                    Versions <span className={styles.count}>({rows.length})</span>
                </h2>
                <p className={styles.hint}>
                    Remove any you do not stock. Each version gets its own SKU when you save.
                </p>
                {shared.length > 0 && (
                    <p className={styles.shared}>
                        Same for all:{" "}
                        {shared.map((group) => (
                            <span key={group.name} className={styles.sharedTag}>
                                <span className={styles.sharedName}>{group.name}</span>
                                {group.values[0]}
                            </span>
                        ))}
                    </p>
                )}
            </header>

            <div className={styles.list}>
                <div className={styles.columns} aria-hidden>
                    <span>Default</span>
                    <span>{varyingNames.join(" · ")}</span>
                    {COLUMNS.map((column) => (
                        <span key={column.field}>{column.label}</span>
                    ))}
                    <span />
                </div>

                {rows.map((row, index) => {
                    const label = versionLabel(row.options, varyingNames);
                    const values = rowValues(base, edits[row.key]);
                    return (
                        <div key={row.key} className={styles.row}>
                            <input
                                type="radio"
                                name={`${id}-default`}
                                className={styles.radio}
                                checked={index === defaultIndex}
                                onChange={() => props.onDefault(row.key)}
                                aria-label={`Make ${label} the default`}
                            />
                            <span className={styles.label}>
                                {label}
                                {index === defaultIndex && (
                                    <span className={styles.defaultTag}>Default</span>
                                )}
                            </span>
                            <div className={styles.fields}>
                                {COLUMNS.map((column) => {
                                    const error = errors[`variants.${index}.${column.field}`];
                                    const errorId = `${id}-${index}-${column.field}-error`;
                                    return (
                                        <div key={column.field} className={styles.cell}>
                                            <span className={styles.cellLabel} aria-hidden>
                                                {column.label}
                                            </span>
                                            <input
                                                className={`${field.input} ${styles.input}`}
                                                value={values[column.field]}
                                                onChange={(event) =>
                                                    props.onEdit(row.key, index, {
                                                        [column.field]: event.target.value,
                                                    })
                                                }
                                                inputMode={column.inputMode}
                                                placeholder={
                                                    column.field === "openingStock"
                                                        ? "0"
                                                        : undefined
                                                }
                                                aria-label={`${column.label} for ${label}`}
                                                aria-invalid={error ? true : undefined}
                                                aria-describedby={error ? errorId : undefined}
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                            {COLUMNS.map((column) => {
                                const error = errors[`variants.${index}.${column.field}`];
                                return error ? (
                                    <p
                                        key={column.field}
                                        id={`${id}-${index}-${column.field}-error`}
                                        className={styles.error}
                                    >
                                        {column.label}: {error}
                                    </p>
                                ) : null;
                            })}
                            <button
                                type="button"
                                className={styles.remove}
                                onClick={() => props.onRemove(row.key)}
                                disabled={rows.length === 1}
                                aria-label={`Remove ${label}`}
                            >
                                <X size={18} aria-hidden />
                            </button>
                        </div>
                    );
                })}
            </div>

            {props.removedCount > 0 && (
                <button type="button" className={styles.restore} onClick={props.onRestore}>
                    <RotateCcw size={16} aria-hidden />
                    Bring back {props.removedCount} removed
                </button>
            )}
        </section>
    );
}
