import { z } from "zod";
import { apiRequest } from "@/lib/api-client";

/** Web-side share kit shape. The API owns it (apps/api share-service.ts). */
const shareKitSchema = z.object({
    caption: z.string(),
    link: z.string(),
    /** False for drafts and scheduled products: customers cannot open the link yet. */
    isPublic: z.boolean(),
    file: z
        .object({
            kind: z.enum(["IMAGE", "VIDEO"]),
            url: z.string(),
            previewUrl: z.string(),
            filename: z.string(),
            mimeType: z.string(),
        })
        .nullable(),
});
export type ShareKit = z.infer<typeof shareKitSchema>;

export function getShareKit(productId: string, signal?: AbortSignal) {
    return apiRequest(`/admin/products/${productId}/share`, {
        schema: shareKitSchema,
        ...(signal ? { signal } : {}),
    });
}

/** Downloads the status file, reporting progress, as a File the share sheet accepts. */
export async function downloadShareFile(
    file: NonNullable<ShareKit["file"]>,
    onProgress: (percent: number) => void,
    signal: AbortSignal,
): Promise<File> {
    const res = await fetch(file.url, { signal });
    if (!res.ok || !res.body) throw new Error(`Download failed (${res.status})`);
    const total = Number(res.headers.get("Content-Length")) || 0;
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
        if (total) onProgress(Math.round((received / total) * 100));
    }
    return new File(chunks as BlobPart[], file.filename, { type: file.mimeType });
}
