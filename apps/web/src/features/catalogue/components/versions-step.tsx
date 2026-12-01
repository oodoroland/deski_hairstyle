"use client";

import { Layers, Package } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { MAX_VARIANTS_ON_CREATE, type OptionDraft } from "../variant-combinations";
import { OptionBuilder } from "./option-builder";
import form from "./product-form.module.css";
import styles from "./versions-step.module.css";

type VersionsStepProps = {
    hasVersions: boolean;
    onHasVersionsChange: (hasVersions: boolean) => void;
    drafts: OptionDraft[];
    onDraftsChange: (drafts: OptionDraft[]) => void;
    /** Versions the options make (before any are removed on the next step). */
    total: number;
    error?: string | undefined;
};

const CHOICES = [
    {
        value: false,
        icon: Package,
        title: "One version",
        text: "One price and one stock count.",
    },
    {
        value: true,
        icon: Layers,
        title: "Different versions",
        text: "e.g. lengths, textures or colours, each with its own price and stock.",
    },
] as const;

/** Step 3: one version, or the options the versions differ by. */
export function VersionsStep(props: VersionsStepProps) {
    const { hasVersions, total } = props;
    return (
        <div className={form.stepCard}>
            <h2 className={form.cardHeader}>Versions</h2>
            <div className={form.cardBody}>
                <div
                    role="radiogroup"
                    aria-label="Does this product come in different versions?"
                    className={styles.choices}
                >
                    <p className={styles.question} aria-hidden>
                        Does this product come in different versions?
                    </p>
                    {CHOICES.map((choice) => (
                        <label key={choice.title} className={styles.choice}>
                            <input
                                type="radio"
                                name="has-versions"
                                checked={hasVersions === choice.value}
                                onChange={() => props.onHasVersionsChange(choice.value)}
                                className={styles.choiceInput}
                            />
                            <choice.icon size={22} aria-hidden className={styles.choiceIcon} />
                            <span>
                                <span className={styles.choiceTitle}>{choice.title}</span>
                                <span className={styles.choiceText}>{choice.text}</span>
                            </span>
                        </label>
                    ))}
                </div>

                {hasVersions && (
                    <>
                        <p className={form.fieldHint}>
                            Add what the versions differ by. Every combination of values becomes a
                            version; you can remove any you do not stock on the next step.
                        </p>
                        <OptionBuilder
                            drafts={props.drafts}
                            onChange={props.onDraftsChange}
                            error={props.error}
                        />
                        {total > MAX_VARIANTS_ON_CREATE ? (
                            <Alert>
                                That makes {total} versions. Add at most {MAX_VARIANTS_ON_CREATE} at
                                once: pick fewer values now and add the rest after saving.
                            </Alert>
                        ) : (
                            total > 1 && (
                                <p className={styles.summary} aria-live="polite">
                                    This makes <strong>{total} versions</strong>. Set their prices
                                    and stock in the next step.
                                </p>
                            )
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
