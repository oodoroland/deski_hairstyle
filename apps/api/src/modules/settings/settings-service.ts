import { errors } from "../../lib/errors.js";
import { isCloudinaryConfigured } from "../../lib/cloudinary.js";
import { destroyInBackground } from "../../lib/cloudinary-admin.js";
import { prisma } from "../../lib/prisma.js";
import { imageUrl, verifiedPublicId, type UploadResult } from "../media/media-service.js";
import { DEFAULT_TRUST_ITEMS, type SettingsUpdate, type TrustItem } from "./settings-schemas.js";

const settingsSelect = {
    name: true,
    tagline: true,
    whatsappPhone: true,
    contactPhone: true,
    contactEmail: true,
    address: true,
    instagramHandle: true,
    tiktokHandle: true,
    storefrontUrl: true,
    logoPublicId: true,
    trustItems: true,
    watermarkEnabled: true,
    watermarkPosition: true,
    watermarkSize: true,
    watermarkOpacity: true,
    updatedAt: true,
} as const;

type SettingsRow = Awaited<ReturnType<typeof findSettings>>;

function findSettings() {
    return prisma.store.findUnique({ where: { singleton: true }, select: settingsSelect });
}

function toSettings(row: NonNullable<SettingsRow>) {
    const items = row.trustItems as TrustItem[];
    const canShow = row.logoPublicId && isCloudinaryConfigured();
    return {
        ...row,
        trustItems: items.length ? items : [...DEFAULT_TRUST_ITEMS],
        logoUrl: canShow ? imageUrl(row.logoPublicId!, 600) : null,
        uploadsEnabled: isCloudinaryConfigured(),
    };
}

/** The shop exists from the moment the owner account is created. */
export async function getSettings() {
    const row = await findSettings();
    if (!row) throw errors.notFound();
    return toSettings(row);
}

/** The logo comes only from a verified Cloudinary upload, never a typed value. */
export async function setLogo(upload: UploadResult | null) {
    const logoPublicId = upload ? verifiedPublicId("logo", upload) : null;
    const before = await getSettings();
    const after = await saveSettings({ logoPublicId });
    // The old file is no longer used anywhere: remove it from Cloudinary.
    if (before.logoPublicId && before.logoPublicId !== logoPublicId) {
        destroyInBackground([
            { resourceType: "image", publicId: before.logoPublicId, deliveryType: "upload" },
        ]);
    }
    return after;
}

export function updateSettings(changes: SettingsUpdate) {
    return saveSettings(changes);
}

async function saveSettings(changes: SettingsUpdate & { logoPublicId?: string | null }) {
    const { count } = await prisma.store.updateMany({
        where: { singleton: true },
        data: changes,
    });
    if (count === 0) throw errors.notFound();
    return getSettings();
}
