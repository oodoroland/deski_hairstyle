"use client";

import { useRef, useState, type DragEvent } from "react";
import { ChevronLeft, ChevronRight, Film, ImagePlus, Play, Trash2 } from "lucide-react";
import { formatDuration, IMAGE_TYPES, MAX_MEDIA, VIDEO_TYPES } from "./media-schemas";
import type { Upload } from "./use-media-uploads";
import styles from "./media-grid.module.css";

export type GridItem = {
    key: string;
    kind: "IMAGE" | "VIDEO";
    thumbUrl: string;
    durationSec: number | null;
    label: string;
    isCover: boolean;
    isProcessing: boolean;
};

type MediaGridProps = {
    items: GridItem[];
    uploads: Upload[];
    errors: string[];
    disabled?: boolean;
    onAdd: (files: File[]) => void;
    onRemove: (item: GridItem) => void;
    onMove: (item: GridItem, step: -1 | 1) => void;
    onLabel: (item: GridItem, label: string) => void;
};

/**
 * Photos and videos of a product, in order. The cover (first video, else first
 * photo) is marked; videos show their length and can carry a short label.
 */
export function MediaGrid({ items, uploads, errors, disabled, ...actions }: MediaGridProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const count = items.length + uploads.length;
    const canAdd = count < MAX_MEDIA && !disabled;

    function handleDrop(event: DragEvent) {
        event.preventDefault();
        setIsDragging(false);
        if (canAdd) actions.onAdd(Array.from(event.dataTransfer.files));
    }

    return (
        <div className={styles.wrap}>
            <p className={styles.hint}>
                Up to {MAX_MEDIA} photos and videos. The first video is the cover (it plays silently
                on the website); without one, the first photo is. Videos up to 60 seconds.
            </p>
            {errors.length > 0 && (
                <ul role="alert" className={styles.errors}>
                    {errors.map((error) => (
                        <li key={error}>{error}</li>
                    ))}
                </ul>
            )}
            <ul className={styles.grid} aria-label="Photos and videos">
                {items.map((item, index) => (
                    <li key={item.key} className={styles.tile}>
                        <figure
                            className={styles.frame}
                            data-processing={item.isProcessing || undefined}
                        >
                            {item.thumbUrl ? (
                                // Cloudinary thumbnail, already sized (or a local preview).
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    src={item.thumbUrl}
                                    alt={`${item.kind === "VIDEO" ? "Video" : "Photo"} ${index + 1}`}
                                />
                            ) : (
                                <span
                                    className={styles.noPreview}
                                    role="img"
                                    aria-label={`Video ${index + 1}`}
                                >
                                    <Film size={28} strokeWidth={1.5} aria-hidden />
                                </span>
                            )}
                            {item.isCover && <span className={styles.cover}>Cover</span>}
                            {item.kind === "VIDEO" && Boolean(item.durationSec) && (
                                <span className={styles.duration}>
                                    <Play size={12} aria-hidden fill="currentColor" />
                                    {formatDuration(item.durationSec ?? 0)}
                                </span>
                            )}
                            {item.isProcessing && (
                                <span className={styles.processing}>Processing…</span>
                            )}
                        </figure>
                        <div className={styles.actions}>
                            <button
                                type="button"
                                className={styles.iconButton}
                                onClick={() => actions.onMove(item, -1)}
                                disabled={disabled || index === 0}
                                aria-label={`Move item ${index + 1} earlier`}
                            >
                                <ChevronLeft size={18} aria-hidden />
                            </button>
                            <button
                                type="button"
                                className={styles.iconButton}
                                onClick={() => actions.onMove(item, 1)}
                                disabled={disabled || index === items.length - 1}
                                aria-label={`Move item ${index + 1} later`}
                            >
                                <ChevronRight size={18} aria-hidden />
                            </button>
                            <button
                                type="button"
                                className={`${styles.iconButton} ${styles.remove}`}
                                onClick={() => actions.onRemove(item)}
                                disabled={disabled}
                                aria-label={`Remove item ${index + 1}`}
                            >
                                <Trash2 size={16} aria-hidden />
                            </button>
                        </div>
                        {item.kind === "VIDEO" && (
                            <LabelInput
                                value={item.label}
                                index={index}
                                disabled={disabled}
                                onSave={(label) => actions.onLabel(item, label)}
                            />
                        )}
                    </li>
                ))}
                {uploads.map((upload) => (
                    <li key={upload.id} className={styles.tile}>
                        <div className={styles.uploading} aria-label={`Uploading ${upload.name}`}>
                            <span className={styles.uploadName}>{upload.name}</span>
                            <span className={styles.bar}>
                                <span style={{ width: `${upload.percent}%` }} />
                            </span>
                            <span className={styles.percent}>{upload.percent}%</span>
                        </div>
                    </li>
                ))}
                {canAdd && (
                    <li className={styles.tile}>
                        <button
                            type="button"
                            className={styles.add}
                            data-dragging={isDragging || undefined}
                            onClick={() => inputRef.current?.click()}
                            onDragOver={(event) => {
                                event.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={handleDrop}
                        >
                            <ImagePlus size={24} strokeWidth={1.5} aria-hidden />
                            <span className={styles.addTitle}>Add photos or videos</span>
                            <span className={styles.addHint}>
                                {count} of {MAX_MEDIA} · or drag here
                            </span>
                        </button>
                    </li>
                )}
            </ul>
            <input
                ref={inputRef}
                type="file"
                accept={[...IMAGE_TYPES, ...VIDEO_TYPES].join(",")}
                multiple
                hidden
                onChange={(event) => {
                    actions.onAdd(Array.from(event.target.files ?? []));
                    event.target.value = "";
                }}
            />
        </div>
    );
}

/** Saved when the field is left or Enter is pressed, only if it changed. */
function LabelInput(props: {
    value: string;
    index: number;
    disabled?: boolean | undefined;
    onSave: (label: string) => void;
}) {
    const [value, setValue] = useState(props.value);
    const commit = () => {
        if (value.trim() !== props.value) props.onSave(value.trim());
    };
    return (
        <input
            className={styles.label}
            value={value}
            maxLength={40}
            disabled={props.disabled}
            placeholder="Label, e.g. The Hairline"
            aria-label={`Label for video ${props.index + 1}`}
            onChange={(event) => setValue(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
                if (event.key === "Enter") {
                    event.preventDefault();
                    commit();
                }
            }}
        />
    );
}
