"use client";

import { Stamp } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useSettingsSection } from "../settings-queries";
import { POSITION_LABELS, WATERMARK_POSITIONS, type Settings } from "../settings-schemas";
import { SettingsCard } from "./settings-card";
import styles from "./settings.module.css";

/**
 * The logo stamped on product photos and videos when they are shown or
 * shared. Applied as media is served, so a change reaches every product at once.
 */
export function WatermarkCard({ settings }: { settings: Settings }) {
    const form = useSettingsSection(
        {
            watermarkEnabled: settings.watermarkEnabled,
            watermarkPosition: settings.watermarkPosition,
            watermarkSize: settings.watermarkSize,
            watermarkOpacity: settings.watermarkOpacity,
        },
        "Watermark",
    );
    const { draft, set } = form;

    return (
        <SettingsCard
            id="watermark-title"
            title="Watermark"
            icon={Stamp}
            description="Your logo on every product photo and video, so shared media always points back to you."
            isDirty={form.isDirty}
            isSaving={form.isSaving}
            formError={form.errors.form}
            onSave={form.save}
            onReset={form.reset}
        >
            <div className={styles.watermarkLayout}>
                <div className={styles.watermarkControls}>
                    <Checkbox
                        label="Add the watermark to photos and videos"
                        checked={draft.watermarkEnabled}
                        onChange={(event) => set("watermarkEnabled", event.target.checked)}
                    />
                    <fieldset className={styles.plainFieldset} disabled={!draft.watermarkEnabled}>
                        <legend className={styles.label}>Position</legend>
                        <div
                            role="radiogroup"
                            aria-label="Position"
                            className={styles.positionGrid}
                        >
                            {WATERMARK_POSITIONS.map((position) => (
                                <label
                                    key={position}
                                    className={styles.positionOption}
                                    data-position={position}
                                >
                                    <input
                                        type="radio"
                                        name="watermark-position"
                                        checked={draft.watermarkPosition === position}
                                        onChange={() => set("watermarkPosition", position)}
                                        className="visually-hidden"
                                    />
                                    {POSITION_LABELS[position]}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <Range
                        label="Size"
                        value={draft.watermarkSize}
                        min={5}
                        max={40}
                        disabled={!draft.watermarkEnabled}
                        onChange={(value) => set("watermarkSize", value)}
                    />
                    <Range
                        label="Opacity"
                        value={draft.watermarkOpacity}
                        min={10}
                        max={100}
                        disabled={!draft.watermarkEnabled}
                        onChange={(value) => set("watermarkOpacity", value)}
                    />
                </div>
                <div className={styles.preview}>
                    <p className={styles.previewLabel}>Preview</p>
                    <div
                        className={styles.samplePhoto}
                        aria-label="Sample product photo with the watermark"
                        role="img"
                    >
                        {draft.watermarkEnabled && (
                            <span
                                className={styles.mark}
                                data-position={draft.watermarkPosition}
                                style={{
                                    width: `${draft.watermarkSize}%`,
                                    opacity: draft.watermarkOpacity / 100,
                                }}
                            >
                                {settings.logoUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={settings.logoUrl} alt="" />
                                ) : (
                                    settings.name
                                )}
                            </span>
                        )}
                    </div>
                    {!settings.logoPublicId && (
                        <p className={styles.muted}>
                            Your shop name stands in until a logo is uploaded.
                        </p>
                    )}
                </div>
            </div>
        </SettingsCard>
    );
}

type RangeProps = {
    label: string;
    value: number;
    min: number;
    max: number;
    disabled: boolean;
    onChange: (value: number) => void;
};

function Range({ label, value, min, max, disabled, onChange }: RangeProps) {
    return (
        <label className={styles.range}>
            <span className={styles.rangeTop}>
                <span className={styles.label}>{label}</span>
                <span className={styles.rangeValue}>{value}%</span>
            </span>
            <input
                type="range"
                min={min}
                max={max}
                value={value}
                disabled={disabled}
                onChange={(event) => onChange(Number(event.target.value))}
            />
        </label>
    );
}
