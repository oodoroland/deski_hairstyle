"use client";

import { CircleCheck, Circle } from "lucide-react";
import styles from "./product-sidebar.module.css";

export type ChecklistItem<Id extends string> = {
    label: string;
    done: boolean;
    required: boolean;
    step: Id;
};

type PublishChecklistProps<Id extends string> = {
    items: ChecklistItem<Id>[];
    onOpenStep: (step: Id) => void;
};

/** What is filled in and what is missing; each item opens its step. */
export function PublishChecklist<Id extends string>({
    items,
    onOpenStep,
}: PublishChecklistProps<Id>) {
    return (
        <ul className={styles.checklist} aria-label="Checklist">
            {items.map((item) => {
                const Icon = item.done ? CircleCheck : Circle;
                return (
                    <li key={item.label}>
                        <button
                            type="button"
                            className={styles.checkItem}
                            data-done={item.done || undefined}
                            onClick={() => onOpenStep(item.step)}
                        >
                            <Icon size={18} strokeWidth={2} aria-hidden />
                            <span>
                                {item.label}
                                {!item.required && (
                                    <span className={styles.optional}> (optional)</span>
                                )}
                            </span>
                            <span className="visually-hidden">
                                {item.done ? ", done" : ", missing"}
                            </span>
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}

/** "Name and price needed" or "Ready to publish", for the phone bar. */
export function checklistSummary(items: { label: string; done: boolean; required: boolean }[]) {
    const missing = items.filter((item) => item.required && !item.done).map((item) => item.label);
    return missing.length === 0 ? "Ready to publish" : `Still needed: ${missing.join(", ")}`;
}
