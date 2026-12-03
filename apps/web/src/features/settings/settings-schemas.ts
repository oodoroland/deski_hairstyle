import { z } from "zod";

/**
 * Web-side settings shapes. The API owns the rules (apps/api settings-schemas.ts).
 * Update in the same PR as any API shape change (ADR-008).
 */

export const TRUST_ICONS = ["TRUCK", "SHIELD", "RETURN", "CLOCK", "CHAT", "BADGE"] as const;
export type TrustIcon = (typeof TRUST_ICONS)[number];

export const WATERMARK_POSITIONS = [
    "TOP_LEFT",
    "TOP_RIGHT",
    "CENTER",
    "BOTTOM_LEFT",
    "BOTTOM_RIGHT",
] as const;
export type WatermarkPosition = (typeof WATERMARK_POSITIONS)[number];

export const POSITION_LABELS: Record<WatermarkPosition, string> = {
    TOP_LEFT: "Top left",
    TOP_RIGHT: "Top right",
    CENTER: "Centre",
    BOTTOM_LEFT: "Bottom left",
    BOTTOM_RIGHT: "Bottom right",
};

const trustItemSchema = z.object({
    icon: z.enum(TRUST_ICONS),
    title: z.string(),
    text: z.string(),
    enabled: z.boolean(),
});
export type TrustItem = z.infer<typeof trustItemSchema>;

export const settingsSchema = z.object({
    name: z.string(),
    tagline: z.string(),
    whatsappPhone: z.string().nullable(),
    contactPhone: z.string(),
    contactEmail: z.string(),
    address: z.string(),
    instagramHandle: z.string(),
    tiktokHandle: z.string(),
    storefrontUrl: z.string(),
    logoPublicId: z.string().nullable(),
    logoUrl: z.string().nullable(),
    /** False until the Cloudinary keys are set on the API. */
    uploadsEnabled: z.boolean(),
    trustItems: z.array(trustItemSchema),
    watermarkEnabled: z.boolean(),
    watermarkPosition: z.enum(WATERMARK_POSITIONS),
    watermarkSize: z.number(),
    watermarkOpacity: z.number(),
    updatedAt: z.string(),
});
export type Settings = z.infer<typeof settingsSchema>;

export const settingsResponseSchema = z.object({ settings: settingsSchema });

/** What a settings card sends: only its own fields. WhatsApp is sent as typed. */
export type SettingsChanges = Partial<
    Omit<Settings, "logoPublicId" | "logoUrl" | "uploadsEnabled" | "updatedAt" | "whatsappPhone">
> & {
    whatsappPhone?: string;
};
