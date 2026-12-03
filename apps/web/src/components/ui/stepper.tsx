"use client";

import { Check, CircleAlert } from "lucide-react";
import styles from "./stepper.module.css";

export type Step<Id extends string> = { id: Id; label: string; hasError?: boolean };

type StepperProps<Id extends string> = {
    steps: Step<Id>[];
    current: Id;
    onSelect: (id: Id) => void;
};

/**
 * Guides without locking: every step can be opened at any time. Steps before
 * the current one show as done; a step with errors is marked.
 */
export function Stepper<Id extends string>({ steps, current, onSelect }: StepperProps<Id>) {
    const currentIndex = steps.findIndex((step) => step.id === current);

    return (
        <nav aria-label="Steps" className={styles.stepper}>
            <p className={styles.compact} aria-hidden>
                Step {currentIndex + 1} of {steps.length} · {steps[currentIndex]?.label}
            </p>
            <ol className={styles.list}>
                {steps.map((step, index) => {
                    const state = step.hasError
                        ? "error"
                        : index === currentIndex
                          ? "current"
                          : index < currentIndex
                            ? "done"
                            : "upcoming";
                    return (
                        <li key={step.id} className={styles.item} data-state={state}>
                            <button
                                type="button"
                                className={styles.button}
                                onClick={() => onSelect(step.id)}
                                aria-current={index === currentIndex ? "step" : undefined}
                            >
                                <span className={styles.marker} aria-hidden>
                                    {state === "error" ? (
                                        <CircleAlert size={16} strokeWidth={2.25} />
                                    ) : state === "done" ? (
                                        <Check size={16} strokeWidth={2.5} />
                                    ) : (
                                        index + 1
                                    )}
                                </span>
                                <span className={styles.label}>
                                    {step.label}
                                    {step.hasError && (
                                        <span className="visually-hidden"> (has errors)</span>
                                    )}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
