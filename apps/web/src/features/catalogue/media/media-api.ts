import { apiRequest } from "@/lib/api-client";
import type { UploadResult } from "@/lib/cloudinary-upload";
import { mediaListResponseSchema } from "./media-schemas";

const base = (productId: string) => `/admin/products/${productId}/media`;

export function listMedia(productId: string, signal?: AbortSignal) {
    return apiRequest(base(productId), {
        schema: mediaListResponseSchema,
        ...(signal ? { signal } : {}),
    });
}

export function attachMedia(productId: string, kind: "IMAGE" | "VIDEO", upload: UploadResult) {
    return apiRequest(base(productId), {
        method: "POST",
        json: { kind, ...upload },
        schema: mediaListResponseSchema,
    });
}

export function setMediaLabel(productId: string, mediaId: string, label: string) {
    return apiRequest(`${base(productId)}/${mediaId}`, {
        method: "PATCH",
        json: { label },
        schema: mediaListResponseSchema,
    });
}

export function reorderMedia(productId: string, ids: string[]) {
    return apiRequest(`${base(productId)}/order`, {
        method: "PUT",
        json: { ids },
        schema: mediaListResponseSchema,
    });
}

export function deleteMedia(productId: string, mediaId: string) {
    return apiRequest(`${base(productId)}/${mediaId}`, {
        method: "DELETE",
        schema: mediaListResponseSchema,
    });
}
