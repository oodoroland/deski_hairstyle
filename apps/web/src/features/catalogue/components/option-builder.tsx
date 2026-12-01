"use client";

import { Plus, Trash2 } from "lucide-react";
import { TextField } from "@/components/ui/text-field";
import { OPTION_PRESETS, presetValues } from "../option-presets";
import { MAX_OPTIONS, type OptionDraft } from "../variant-combinations";
import { OptionChips } from "./option-chips";
import { TagInput } from "./tag-input";
import styles from "./versions-step.module.css";

type OptionBuilderProps = {
    drafts: OptionDraft[];
    onChange: (drafts: OptionDraft[]) => void;
    error?: string | undefined;
};

/** Preset values keep the preset's order (12" before 14"); typed values follow. */
function ordered(name: string, values: string[]): string[] {
    const preset = presetValues(name);
    return [
        ...preset.filter((value) => values.includes(value)),
        ...values.filter((value) => !preset.includes(value)),
    ];
}

/** Define what the versions differ by: each option is a name and the values it comes in. */
export function OptionBuilder({ drafts, onChange, error }: OptionBuilderProps) {
    const used = drafts.map((draft) => draft.name.trim().toLowerCase());
    const isFull = drafts.length >= MAX_OPTIONS;

    const add = (name: string) =>
        onChange([...drafts, { id: crypto.randomUUID(), name, values: [] }]);
    const update = (id: string, patch: Partial<OptionDraft>) =>
        onChange(drafts.map((draft) => (draft.id === id ? { ...draft, ...patch } : draft)));

    return (
        <div className={styles.builder}>
            {drafts.map((draft, index) => {
                const quickPicks = presetValues(draft.name);
                const position = index + 1;
                return (
                    <fieldset key={draft.id} className={styles.option}>
                        <legend className="visually-hidden">Option {position}</legend>
                        <div className={styles.optionHead}>
                            <TextField
                                label={`Option ${position} name`}
                                value={draft.name}
                                onChange={(event) => update(draft.id, { name: event.target.value })}
                                maxLength={40}
                                placeholder="e.g. Colour"
                            />
                            <button
                                type="button"
                                className={styles.removeOption}
                                onClick={() => onChange(drafts.filter((d) => d.id !== draft.id))}
                                aria-label={`Remove option ${draft.name || position}`}
                            >
                                <Trash2 size={18} aria-hidden />
                            </button>
                        </div>
                        {quickPicks.length > 0 && (
                            <OptionChips
                                name={draft.name}
                                label="Tap to add"
                                values={quickPicks}
                                selected={draft.values}
                                onChange={(values) =>
                                    update(draft.id, { values: ordered(draft.name, values) })
                                }
                            />
                        )}
                        <TagInput
                            label={`${draft.name.trim() || `Option ${position}`} values`}
                            values={draft.values}
                            onChange={(values) =>
                                update(draft.id, { values: ordered(draft.name, values) })
                            }
                            max={20}
                            maxLength={80}
                            placeholder={
                                quickPicks.length > 0
                                    ? "Another value, then Enter"
                                    : "Type a value, then Enter"
                            }
                            hint={
                                draft.values.length === 1
                                    ? "Only one value: every version will have it."
                                    : undefined
                            }
                        />
                    </fieldset>
                );
            })}

            {error && <p className={styles.error}>{error}</p>}

            <div className={styles.addRow}>
                {OPTION_PRESETS.filter((preset) => !used.includes(preset.name.toLowerCase())).map(
                    (preset) => (
                        <button
                            key={preset.name}
                            type="button"
                            className={styles.addButton}
                            onClick={() => add(preset.name)}
                            disabled={isFull}
                        >
                            <Plus size={16} aria-hidden /> {preset.name}
                        </button>
                    ),
                )}
                <button
                    type="button"
                    className={styles.addButton}
                    onClick={() => add("")}
                    disabled={isFull}
                >
                    <Plus size={16} aria-hidden /> Other option
                </button>
            </div>
        </div>
    );
}
