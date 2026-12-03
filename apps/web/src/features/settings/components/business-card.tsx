"use client";

import { Store } from "lucide-react";
import { TextAreaField } from "@/components/ui/textarea-field";
import { TextField } from "@/components/ui/text-field";
import { formatPhone } from "@/features/orders/order-schemas";
import { useSettingsSection } from "../settings-queries";
import type { Settings } from "../settings-schemas";
import { LogoField } from "./logo-field";
import { SettingsCard } from "./settings-card";
import styles from "./settings.module.css";

/** Name, contact details and social handles, as customers will see them. */
export function BusinessCard({ settings }: { settings: Settings }) {
    const form = useSettingsSection(
        {
            name: settings.name,
            tagline: settings.tagline,
            whatsappPhone: settings.whatsappPhone ? formatPhone(settings.whatsappPhone) : "",
            contactPhone: settings.contactPhone,
            contactEmail: settings.contactEmail,
            address: settings.address,
            instagramHandle: settings.instagramHandle ? `@${settings.instagramHandle}` : "",
            tiktokHandle: settings.tiktokHandle ? `@${settings.tiktokHandle}` : "",
            storefrontUrl: settings.storefrontUrl,
        },
        "Business details",
    );
    const { draft, set, errors } = form;

    return (
        <SettingsCard
            id="business-title"
            title="Business"
            icon={Store}
            description="Your shop's name and how customers reach you, shown on the website and in shared links."
            isDirty={form.isDirty}
            isSaving={form.isSaving}
            formError={errors.form}
            onSave={form.save}
            onReset={form.reset}
        >
            <LogoField settings={settings} />
            <div className={styles.grid}>
                <TextField
                    label="Shop name"
                    value={draft.name}
                    onChange={(event) => set("name", event.target.value)}
                    maxLength={80}
                    error={errors.name}
                    required
                />
                <TextField
                    label="Tagline (optional)"
                    value={draft.tagline}
                    onChange={(event) => set("tagline", event.target.value)}
                    maxLength={120}
                    placeholder="e.g. Beauty. Confidence. You."
                    error={errors.tagline}
                />
                <TextField
                    label="WhatsApp number"
                    type="tel"
                    inputMode="tel"
                    value={draft.whatsappPhone}
                    onChange={(event) => set("whatsappPhone", event.target.value)}
                    placeholder="0803 123 4567"
                    hint="Customers tap Chat on WhatsApp to reach this number."
                    error={errors.whatsappPhone}
                />
                <TextField
                    label="Phone for calls (optional)"
                    type="tel"
                    inputMode="tel"
                    value={draft.contactPhone}
                    onChange={(event) => set("contactPhone", event.target.value)}
                    maxLength={40}
                    error={errors.contactPhone}
                />
                <TextField
                    label="Email (optional)"
                    type="email"
                    value={draft.contactEmail}
                    onChange={(event) => set("contactEmail", event.target.value)}
                    error={errors.contactEmail}
                />
                <TextField
                    label="Website address"
                    inputMode="url"
                    value={draft.storefrontUrl}
                    onChange={(event) => set("storefrontUrl", event.target.value)}
                    placeholder="https://deskihair.com"
                    hint="Used in the links you share. Add it once the shop is online."
                    error={errors.storefrontUrl}
                />
                <TextField
                    label="Instagram (optional)"
                    value={draft.instagramHandle}
                    onChange={(event) => set("instagramHandle", event.target.value)}
                    placeholder="@deskihair"
                    error={errors.instagramHandle}
                />
                <TextField
                    label="TikTok (optional)"
                    value={draft.tiktokHandle}
                    onChange={(event) => set("tiktokHandle", event.target.value)}
                    placeholder="@deskihair"
                    error={errors.tiktokHandle}
                />
            </div>
            <TextAreaField
                label="Shop address (optional)"
                value={draft.address}
                onChange={(event) => set("address", event.target.value)}
                maxLength={300}
                placeholder="e.g. Shop 12, Admiralty Way, Lekki Phase 1, Lagos"
                error={errors.address}
            />
        </SettingsCard>
    );
}
