"use client";

import type { FormEvent, ReactNode } from "react";
import { Check, type LucideIcon } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import styles from "./settings.module.css";

type SettingsCardProps = {
    id: string;
    title: string;
    icon: LucideIcon;
    description: string;
    isDirty: boolean;
    isSaving: boolean;
    formError?: string | undefined;
    onSave: () => void;
    onReset: () => void;
    children: ReactNode;
};

/** One settings section, saved on its own. Save and Discard appear once something changes. */
export function SettingsCard({
    id,
    title,
    icon: Icon,
    description,
    isDirty,
    isSaving,
    formError,
    onSave,
    onReset,
    children,
}: SettingsCardProps) {
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isDirty) onSave();
    }

    return (
        <section className={styles.card} aria-labelledby={id}>
            <div className={styles.cardHeader}>
                <Icon size={20} aria-hidden />
                <div>
                    <h2 id={id} className={styles.cardTitle}>
                        {title}
                    </h2>
                    <p className={styles.muted}>{description}</p>
                </div>
            </div>
            <form className={styles.cardBody} onSubmit={handleSubmit} noValidate>
                {formError && <Alert>{formError}</Alert>}
                {children}
                <div className={styles.cardFooter} data-dirty={isDirty || undefined}>
                    <p className={styles.muted}>
                        {isDirty ? "You have unsaved changes." : "All changes saved."}
                    </p>
                    {isDirty && (
                        <div className={styles.footerActions}>
                            <Button variant="secondary" onClick={onReset} disabled={isSaving}>
                                Discard
                            </Button>
                            <Button type="submit" icon={Check} isLoading={isSaving}>
                                Save changes
                            </Button>
                        </div>
                    )}
                </div>
            </form>
        </section>
    );
}
