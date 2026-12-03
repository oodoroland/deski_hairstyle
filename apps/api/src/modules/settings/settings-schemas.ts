import { z } from "zod";
import { normalizePhone, PHONE_MESSAGE } from "../customers/phone.js";

export const TRUST_ICONS = ["TRUCK", "SHIELD", "RETURN", "CLOCK", "CHAT", "BADGE"] as const;
export const WATERMARK_POSITIONS = [
    "TOP_LEFT",
    "TOP_RIGHT",
    "BOTTOM_LEFT",
    "BOTTOM_RIGHT",
    "CENTER",
] as const;

/** Shown until the owner edits the strip; a new shop gets these. */
export const DEFAULT_TRUST_ITEMS = [
    { icon: "TRUCK", title: "Delivery", text: "1 to 3 days (Lagos)", enabled: true },
    { icon: "SHIELD", title: "Secure", text: "Payment", enabled: true },
    { icon: "RETURN", title: "Easy", text: "Returns (7 days)", enabled: true },
] as const;

const trustItemSchema = z.strictObject({
    icon: z.enum(TRUST_ICONS, "Choose an icon."),
    title: z.string().trim().min(1, "Enter a title.").max(30, "At most 30 characters."),
    text: z.string().trim().max(50, "At most 50 characters."),
    enabled: z.boolean(),
});
export type TrustItem = z.infer<typeof trustItemSchema>;

/** "@deski.hair", "deski.hair" and "instagram.com/deski.hair" are all "deski.hair". */
const handle = z
    .string()
    .trim()
    .transform((value) =>
        value
            .replace(/^(https?:\/\/)?(www\.)?[a-z]+\.com\//i, "")
            .replace(/^@/, "")
            .replace(/\/+$/, ""),
    )
    .refine((value) => value === "" || /^[A-Za-z0-9._]{1,30}$/.test(value), {
        message: "Enter the handle, e.g. @deskihair.",
    });

const optionalText = (max: number) => z.string().trim().max(max, `At most ${max} characters.`);

/** Every section saves on its own, so every field is optional. */
export const settingsUpdateSchema = z
    .strictObject({
        name: z.string().trim().min(1, "Enter the shop name.").max(80, "At most 80 characters."),
        tagline: optionalText(120),
        whatsappPhone: z
            .string()
            .trim()
            .transform((value, ctx) => {
                if (value === "") return null;
                const e164 = normalizePhone(value);
                if (!e164) ctx.addIssue({ code: "custom", message: PHONE_MESSAGE });
                return e164 ?? z.NEVER;
            }),
        contactPhone: optionalText(40),
        contactEmail: z.union([z.literal(""), z.email("Enter a valid email address.").max(200)]),
        address: optionalText(300),
        instagramHandle: handle,
        tiktokHandle: handle,
        storefrontUrl: z
            .string()
            .trim()
            .transform((value) => value.replace(/\/+$/, ""))
            .refine(
                (value) =>
                    value === "" ||
                    (URL.canParse(value) &&
                        /^https?:$/.test(new URL(value).protocol) &&
                        new URL(value).origin === value),
                { message: "Enter the shop's web address, e.g. https://deskihair.com." },
            ),
        trustItems: z.array(trustItemSchema).length(3, "The trust strip has three items."),
        watermarkEnabled: z.boolean(),
        watermarkPosition: z.enum(WATERMARK_POSITIONS, "Choose a position."),
        watermarkSize: z.number().int().min(5, "At least 5%.").max(40, "At most 40%."),
        watermarkOpacity: z.number().int().min(10, "At least 10%.").max(100, "At most 100%."),
    })
    .partial();
export type SettingsUpdate = z.infer<typeof settingsUpdateSchema>;
