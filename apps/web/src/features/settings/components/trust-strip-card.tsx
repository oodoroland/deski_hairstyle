"use client";

import { ShieldCheck } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { TextField } from "@/components/ui/text-field";
import { useSettingsSection } from "../settings-queries";
import { TRUST_ICONS, type Settings, type TrustItem } from "../settings-schemas";
import { SettingsCard } from "./settings-card";
import { TRUST_ICON_COMPONENTS, TRUST_ICON_LABELS } from "./trust-icons";
import styles from "./settings.module.css";

/**
 * The three promises shown under every product on the website. They must be
 * true: they are what the shop commits to.
 */
export function TrustStripCard({ settings }: { settings: Settings }) {
    const form = useSettingsSection({ trustItems: settings.trustItems }, "Trust strip");
    const items = form.draft.trustItems;

    function change(index: number, patch: Partial<TrustItem>) {
        form.set(
            "trustItems",
            items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
        );
    }

    return (
        <SettingsCard
            id="trust-title"
            title="Trust strip"
            icon={ShieldCheck}
            description="Three short promises shown on every product page. Only promise what the shop really does."
            isDirty={form.isDirty}
            isSaving={form.isSaving}
            formError={form.errors.form ?? form.errors.trustItems}
            onSave={form.save}
            onReset={form.reset}
        >
            <TrustPreview items={items} />
            {items.map((item, index) => (
                <fieldset
                    key={index}
                    className={styles.trustItem}
                    data-off={!item.enabled || undefined}
                >
                    <legend className={styles.trustLegend}>Item {index + 1}</legend>
                    <div
                        role="radiogroup"
                        aria-label={`Icon for item ${index + 1}`}
                        className={styles.iconPicker}
                    >
                        {TRUST_ICONS.map((icon) => {
                            const Icon = TRUST_ICON_COMPONENTS[icon];
                            return (
                                <label
                                    key={icon}
                                    className={styles.iconOption}
                                    title={TRUST_ICON_LABELS[icon]}
                                >
                                    <input
                                        type="radio"
                                        name={`trust-icon-${index}`}
                                        checked={item.icon === icon}
                                        onChange={() => change(index, { icon })}
                                        className="visually-hidden"
                                    />
                                    <Icon size={18} aria-hidden />
                                    <span className="visually-hidden">
                                        {TRUST_ICON_LABELS[icon]}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                    <div className={styles.grid}>
                        <TextField
                            label="Title"
                            value={item.title}
                            onChange={(event) => change(index, { title: event.target.value })}
                            maxLength={30}
                            error={form.errors[`trustItems.${index}.title`]}
                        />
                        <TextField
                            label="Detail"
                            value={item.text}
                            onChange={(event) => change(index, { text: event.target.value })}
                            maxLength={50}
                            error={form.errors[`trustItems.${index}.text`]}
                        />
                    </div>
                    <Checkbox
                        label="Show on the website"
                        checked={item.enabled}
                        onChange={(event) => change(index, { enabled: event.target.checked })}
                    />
                </fieldset>
            ))}
        </SettingsCard>
    );
}

/** As customers will see it, under the Add to cart button. */
function TrustPreview({ items }: { items: TrustItem[] }) {
    const shown = items.filter((item) => item.enabled);
    return (
        <div className={styles.preview}>
            <p className={styles.previewLabel}>Preview</p>
            {shown.length === 0 ? (
                <p className={styles.muted}>Nothing shown: every item is switched off.</p>
            ) : (
                <ul className={styles.trustStrip} aria-label="Trust strip preview">
                    {shown.map((item, index) => {
                        const Icon = TRUST_ICON_COMPONENTS[item.icon];
                        return (
                            <li key={index} className={styles.trustTile}>
                                <Icon size={24} aria-hidden />
                                <span>
                                    <strong>{item.title || "Title"}</strong>
                                    {item.text && <span>{item.text}</span>}
                                </span>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
