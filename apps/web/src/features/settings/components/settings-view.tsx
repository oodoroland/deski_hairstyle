"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import { useSettings } from "../settings-queries";
import { BusinessCard } from "./business-card";
import { TrustStripCard } from "./trust-strip-card";
import { WatermarkCard } from "./watermark-card";
import type { Settings } from "../settings-schemas";
import styles from "./settings.module.css";

const BUSINESS_FIELDS = [
    "name",
    "tagline",
    "whatsappPhone",
    "contactPhone",
    "contactEmail",
    "address",
    "instagramHandle",
    "tiktokHandle",
    "storefrontUrl",
] as const;
const WATERMARK_FIELDS = [
    "watermarkEnabled",
    "watermarkPosition",
    "watermarkSize",
    "watermarkOpacity",
] as const;

function sectionKey(settings: Settings, fields: readonly (keyof Settings)[]): string {
    return JSON.stringify(fields.map((field) => settings[field]));
}

/**
 * Each card saves on its own. A card's `key` is its own saved values, so a
 * save restarts only that card (showing what the API stored) and never wipes
 * unsaved edits in the others.
 */
export function SettingsView() {
    const query = useSettings();
    if (query.isPending) {
        return (
            <div className={styles.page} aria-busy="true">
                <span className="visually-hidden">Loading settings…</span>
                <Skeleton height={420} />
                <Skeleton height={320} />
            </div>
        );
    }
    if (query.isError) {
        return (
            <Alert
                action={
                    <Button variant="secondary" onClick={() => query.refetch()}>
                        Retry
                    </Button>
                }
            >
                {errorMessage(query.error)}
            </Alert>
        );
    }
    const { settings } = query.data;
    return (
        <div className={styles.page}>
            <BusinessCard key={sectionKey(settings, BUSINESS_FIELDS)} settings={settings} />
            <TrustStripCard key={sectionKey(settings, ["trustItems"])} settings={settings} />
            <WatermarkCard key={sectionKey(settings, WATERMARK_FIELDS)} settings={settings} />
        </div>
    );
}
