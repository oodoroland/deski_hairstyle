import { apiRequest } from "@/lib/api-client";
import type { UploadResult } from "@/lib/cloudinary-upload";
import { settingsResponseSchema, type SettingsChanges } from "./settings-schemas";

export function getSettings(signal?: AbortSignal) {
    return apiRequest("/admin/settings", {
        schema: settingsResponseSchema,
        ...(signal ? { signal } : {}),
    });
}

/** Saves a logo Cloudinary has just stored; the API verifies the upload first. */
export function setLogo(upload: UploadResult) {
    return apiRequest("/admin/settings/logo", {
        method: "PUT",
        json: upload,
        schema: settingsResponseSchema,
    });
}

export function removeLogo() {
    return apiRequest("/admin/settings/logo", {
        method: "DELETE",
        schema: settingsResponseSchema,
    });
}

export function updateSettings(changes: SettingsChanges) {
    return apiRequest("/admin/settings", {
        method: "PATCH",
        json: changes,
        schema: settingsResponseSchema,
    });
}
