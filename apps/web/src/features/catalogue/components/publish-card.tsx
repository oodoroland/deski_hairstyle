"use client";

import { useId, type ReactNode } from "react";
import { CloudUpload, Save, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import styles from "./product-sidebar.module.css";

export type PublishMode = "now" | "draft" | "schedule";

export type PublishChoice = { mode: PublishMode; scheduledFor: string };

/** Wording for a new product, and for one that already exists. */
const MODE_LABELS = {
    create: { now: "Publish immediately", draft: "Save as draft", schedule: "Schedule for later" },
    edit: { now: "Published", draft: "Draft", schedule: "Scheduled" },
} as const;
const MODES: PublishMode[] = ["now", "draft", "schedule"];

const SUBMIT = {
    now: { label: "Publish Product", icon: CloudUpload },
    draft: { label: "Save Draft", icon: Save },
    schedule: { label: "Schedule Product", icon: CalendarClock },
} as const;

/** `datetime-local` value for "now", as the minimum selectable time. */
function localNow(): string {
    const now = new Date();
    now.setSeconds(0, 0);
    return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

/** The stored product as a publish choice, for the edit form. */
export function publishChoiceFrom(product: {
    status: string;
    publishAt: string | null;
}): PublishChoice {
    if (product.status === "DRAFT") return { mode: "draft", scheduledFor: "" };
    if (product.publishAt && new Date(product.publishAt).getTime() > Date.now()) {
        const at = new Date(product.publishAt);
        const local = new Date(at.getTime() - at.getTimezoneOffset() * 60_000);
        return { mode: "schedule", scheduledFor: local.toISOString().slice(0, 16) };
    }
    return { mode: "now", scheduledFor: "" };
}

/** The publish choice as API fields. A scheduled time is sent as an absolute ISO instant. */
export function toPublishFields({ mode, scheduledFor }: PublishChoice) {
    if (mode === "draft") return { status: "DRAFT" as const, publishAt: null };
    if (mode === "schedule" && scheduledFor) {
        return { status: "PUBLISHED" as const, publishAt: new Date(scheduledFor).toISOString() };
    }
    return { status: "PUBLISHED" as const, publishAt: null };
}

type PublishOptionsProps = {
    value: PublishChoice;
    onChange: (value: PublishChoice) => void;
    wording: keyof typeof MODE_LABELS;
    error?: string | undefined;
};

/** The three radios and, for "schedule", the date and time. */
export function PublishOptions({ value, onChange, wording, error }: PublishOptionsProps) {
    const id = useId();
    return (
        <>
            <fieldset className={styles.radios}>
                <legend className="visually-hidden">When to publish</legend>
                {MODES.map((mode) => (
                    <label key={mode} className={styles.radio}>
                        <input
                            type="radio"
                            name={`${id}-mode`}
                            value={mode}
                            checked={value.mode === mode}
                            onChange={() => onChange({ ...value, mode })}
                        />
                        {MODE_LABELS[wording][mode]}
                    </label>
                ))}
            </fieldset>
            {value.mode === "schedule" && (
                <div className={styles.schedule}>
                    <label htmlFor={`${id}-date`} className={styles.fieldLabel}>
                        Publish on
                    </label>
                    <input
                        id={`${id}-date`}
                        type="datetime-local"
                        min={localNow()}
                        value={value.scheduledFor}
                        onChange={(event) =>
                            onChange({ ...value, scheduledFor: event.target.value })
                        }
                        className={styles.dateInput}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? `${id}-date-error` : undefined}
                        required
                    />
                    {error && (
                        <span id={`${id}-date-error`} className={styles.fieldError}>
                            {error}
                        </span>
                    )}
                </div>
            )}
        </>
    );
}

type PublishCardProps = {
    title: string;
    wording: keyof typeof MODE_LABELS;
    value: PublishChoice;
    onChange: (value: PublishChoice) => void;
    isSaving: boolean;
    error?: string | undefined;
    /** Form-level error, shown above the button. */
    alert?: ReactNode;
    /** Replaces the mode-based label, e.g. "Save changes" when editing. */
    submitLabel?: string;
    /** Must be set when the card sits outside the <form> (edit page). */
    formId?: string;
    /** Checklist and anything else under the button. */
    children?: ReactNode;
};

/** Publish choice, the main button (hidden on phones, where the bottom bar has it) and a checklist. */
export function PublishCard(props: PublishCardProps) {
    const id = useId();
    const submit = SUBMIT[props.value.mode];

    return (
        <section className={styles.sideCard} aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`} className={styles.sideTitle}>
                {props.title}
            </h2>
            <div className={styles.sideBody}>
                <PublishOptions
                    value={props.value}
                    onChange={props.onChange}
                    wording={props.wording}
                    error={props.error}
                />
                {props.alert}
                <div className={styles.desktopOnly}>
                    <Button
                        type="submit"
                        form={props.formId}
                        icon={props.submitLabel ? Save : submit.icon}
                        isLoading={props.isSaving}
                        fullWidth
                    >
                        {props.submitLabel ?? submit.label}
                    </Button>
                </div>
                {props.children}
            </div>
        </section>
    );
}

/** The submit button's label and icon for the current choice, for the phone bar. */
export function submitFor(mode: PublishMode) {
    return SUBMIT[mode];
}
