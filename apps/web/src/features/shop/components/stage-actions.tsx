"use client";

import { useEffect, useState } from "react";
import { Check, Heart, Share2 } from "lucide-react";
import { toggleSaved, useSaved, type SavedStyle } from "../saved-store";
import { usePageUrl } from "../use-page-url";
import styles from "./stage-actions.module.css";

/**
 * Save and Share, on the stage beside the style. Share opens the phone's
 * share sheet (WhatsApp, Instagram); where there is none it copies the link.
 */
export function StageActions({ style }: { style: SavedStyle }) {
    const isSaved = useSaved().some((s) => s.slug === style.slug);
    const pageUrl = usePageUrl(`/styles/${style.slug}`);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = window.setTimeout(() => setCopied(false), 2000);
        return () => window.clearTimeout(timer);
    }, [copied]);

    const share = async () => {
        if (navigator.share) {
            await navigator.share({ title: style.name, url: pageUrl }).catch(() => undefined);
            return;
        }
        try {
            await navigator.clipboard.writeText(pageUrl);
            setCopied(true);
        } catch {
            // Clipboard blocked: nothing to confirm.
        }
    };

    return (
        <div className={styles.actions}>
            <button
                type="button"
                className={styles.action}
                onClick={() => toggleSaved(style)}
                aria-pressed={isSaved}
                aria-label={isSaved ? "Saved. Remove from saved" : "Save this style"}
            >
                <span className={styles.actionIcon}>
                    <Heart size={22} fill={isSaved ? "currentColor" : "none"} aria-hidden />
                </span>
                <span aria-hidden>{isSaved ? "Saved" : "Save"}</span>
            </button>
            <button
                type="button"
                className={styles.action}
                onClick={share}
                aria-label="Share this style"
            >
                <span className={styles.actionIcon}>
                    {copied ? <Check size={22} aria-hidden /> : <Share2 size={22} aria-hidden />}
                </span>
                <span aria-hidden>{copied ? "Copied" : "Share"}</span>
            </button>
            <span className="visually-hidden" role="status">
                {copied ? "Link copied" : ""}
            </span>
        </div>
    );
}
