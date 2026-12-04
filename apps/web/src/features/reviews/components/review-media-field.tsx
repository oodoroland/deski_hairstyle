"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Play, X } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { IMAGE_TYPES, VIDEO_TYPES } from "@/features/catalogue/media/media-schemas";
import { useMediaUploads, type Uploaded } from "@/features/catalogue/media/use-media-uploads";
import { MAX_REVIEW_PHOTOS } from "../review-schemas";
import styles from "./reviews.module.css";

const REVIEW_PURPOSES = { image: "reviewImage", video: "reviewVideo" } as const;
const isVideo = (file: File) => VIDEO_TYPES.includes(file.type);

/**
 * One video, or up to three photos, uploaded as soon as they are chosen.
 * The files are only kept once the review is saved.
 */
export function ReviewMediaField({
    files,
    onChange,
    error,
    signaturePath,
    hint = "The photo or video the customer sent, up to 60 seconds. Shown with your watermark.",
}: {
    files: Uploaded[];
    onChange: (files: Uploaded[]) => void;
    error?: string | undefined;
    /** A buyer's review link signs its own uploads. */
    signaturePath?: string;
    hint?: string;
}) {
    const input = useRef<HTMLInputElement>(null);
    // Files finish one after another: each adds to the list as it stands, not
    // to the list of the render that started the upload.
    const latest = useRef(files);
    useEffect(() => {
        latest.current = files;
    }, [files]);
    const hasVideo = files.some((f) => f.kind === "VIDEO");
    const room = hasVideo ? 0 : MAX_REVIEW_PHOTOS - files.length;
    const uploads = useMediaUploads(
        room,
        (file) => {
            latest.current = [...latest.current, file];
            onChange(latest.current);
        },
        {
            purposes: REVIEW_PURPOSES,
            fullMessage: "Remove a file first: one video, or up to three photos.",
            ...(signaturePath ? { signaturePath } : {}),
        },
    );

    // A rule the upload hook does not know: a video goes alone.
    const [ruleError, setRuleError] = useState<string | null>(null);
    function choose(chosen: File[]) {
        const withVideo = chosen.some(isVideo);
        if (withVideo && (chosen.length > 1 || files.length > 0)) {
            uploads.clearErrors();
            setRuleError("Add one video on its own, or up to three photos.");
            return;
        }
        setRuleError(null);
        void uploads.add(chosen);
    }

    const busy = uploads.uploads.length > 0;
    return (
        <div className={styles.field}>
            <span className={styles.fieldLabel}>Photos or video</span>
            <ul className={styles.mediaGrid} aria-label="Chosen files">
                {files.map((file, index) => (
                    <li key={file.upload.publicId} className={styles.mediaItem}>
                        {file.previewUrl ? (
                            // oxlint-disable-next-line nextjs/no-img-element -- a local preview of the chosen file
                            <img src={file.previewUrl} alt="" />
                        ) : null}
                        {file.kind === "VIDEO" && (
                            <span className={styles.playMark} aria-hidden>
                                <Play size={14} fill="currentColor" />
                            </span>
                        )}
                        <button
                            type="button"
                            className={styles.removeFile}
                            onClick={() => {
                                setRuleError(null);
                                onChange(files.filter((_, i) => i !== index));
                            }}
                            aria-label={`Remove ${file.kind === "VIDEO" ? "video" : `photo ${index + 1}`}`}
                        >
                            <X size={14} aria-hidden />
                        </button>
                    </li>
                ))}
                {uploads.uploads.map((upload) => (
                    <li key={upload.id} className={styles.mediaItem} aria-busy="true">
                        <span className={styles.progress}>
                            <Loader2 size={18} aria-hidden className={styles.spin} />
                            {upload.percent}%
                        </span>
                    </li>
                ))}
                {room > 0 && !busy && (
                    <li>
                        <button
                            type="button"
                            className={styles.addFile}
                            onClick={() => input.current?.click()}
                        >
                            <ImagePlus size={20} aria-hidden />
                            {files.length ? "Add photo" : "Add photos or a video"}
                        </button>
                    </li>
                )}
            </ul>
            <input
                ref={input}
                type="file"
                hidden
                multiple={!files.length}
                accept={[...IMAGE_TYPES, ...(files.length ? [] : VIDEO_TYPES)].join(",")}
                onChange={(event) => {
                    choose(Array.from(event.target.files ?? []));
                    event.target.value = "";
                }}
            />
            <p className={styles.hint}>{hint}</p>
            {[...uploads.errors, ...(ruleError ? [ruleError] : []), ...(error ? [error] : [])].map(
                (message) => (
                    <Alert key={message}>{message}</Alert>
                ),
            )}
        </div>
    );
}
