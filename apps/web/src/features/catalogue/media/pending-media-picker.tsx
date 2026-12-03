"use client";

import { useEffect, useRef } from "react";
import { MediaGrid, type GridItem } from "./media-grid";
import { MAX_MEDIA } from "./media-schemas";
import { useMediaUploads, type Uploaded } from "./use-media-uploads";

/** Uploaded to Cloudinary already; attached to the product once it is created. */
export type PendingMedia = Uploaded & { key: string; label: string };

type PendingMediaPickerProps = {
    value: PendingMedia[];
    onChange: (next: PendingMedia[] | ((current: PendingMedia[]) => PendingMedia[])) => void;
};

/** Same rule as the API: the first video is the cover, else the first photo. */
function coverKey(items: PendingMedia[]): string | null {
    return (items.find((item) => item.kind === "VIDEO") ?? items[0])?.key ?? null;
}

/** Media for a product not saved yet: files upload now and are added on save. */
export function PendingMediaPicker({ value, onChange }: PendingMediaPickerProps) {
    const uploads = useMediaUploads(MAX_MEDIA - value.length, (file) =>
        onChange((current) => [...current, { ...file, key: crypto.randomUUID(), label: "" }]),
    );
    // Free the local previews when the form is left.
    const latest = useRef(value);
    useEffect(() => {
        latest.current = value;
    }, [value]);
    useEffect(
        () => () => latest.current.forEach((item) => URL.revokeObjectURL(item.previewUrl)),
        [],
    );

    const cover = coverKey(value);
    const items: GridItem[] = value.map((item) => ({
        key: item.key,
        kind: item.kind,
        thumbUrl: item.previewUrl,
        durationSec: item.durationSec,
        label: item.label,
        isCover: item.key === cover,
        isProcessing: false,
    }));

    return (
        <MediaGrid
            items={items}
            uploads={uploads.uploads}
            errors={uploads.errors}
            onAdd={(files) => void uploads.add(files)}
            onRemove={(item) => {
                const removed = value.find((m) => m.key === item.key);
                if (removed) URL.revokeObjectURL(removed.previewUrl);
                onChange((current) => current.filter((m) => m.key !== item.key));
            }}
            onMove={(item, step) =>
                onChange((current) => {
                    const next = [...current];
                    const from = next.findIndex((m) => m.key === item.key);
                    [next[from], next[from + step]] = [next[from + step]!, next[from]!];
                    return next;
                })
            }
            onLabel={(item, label) =>
                onChange((current) =>
                    current.map((m) => (m.key === item.key ? { ...m, label } : m)),
                )
            }
        />
    );
}
