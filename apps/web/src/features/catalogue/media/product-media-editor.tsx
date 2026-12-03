"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import { useSettings } from "@/features/settings/settings-queries";
import { attachMedia } from "./media-api";
import { MediaGrid, type GridItem } from "./media-grid";
import {
    mediaKey,
    useDeleteMedia,
    useLabelMedia,
    useProductMedia,
    useReorderMedia,
} from "./media-queries";
import { MAX_MEDIA, type MediaItem } from "./media-schemas";
import { useMediaUploads } from "./use-media-uploads";

const toGridItem = (item: MediaItem): GridItem => ({
    key: item.id,
    kind: item.kind,
    thumbUrl: item.thumbUrl,
    durationSec: item.durationSec,
    label: item.label,
    isCover: item.isCover,
    isProcessing: item.status === "PROCESSING",
});

/** A saved product's media: every change is saved at once. */
export function ProductMediaEditor({ productId }: { productId: string }) {
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const query = useProductMedia(productId);
    const settings = useSettings();
    const remove = useDeleteMedia(productId);
    const reorder = useReorderMedia(productId);
    const label = useLabelMedia(productId);
    const media = query.data?.media ?? [];
    const uploads = useMediaUploads(
        MAX_MEDIA - media.length,
        async ({ kind, upload, previewUrl }) => {
            URL.revokeObjectURL(previewUrl);
            queryClient.setQueryData(
                mediaKey(productId),
                await attachMedia(productId, kind, upload),
            );
        },
    );

    if (query.isPending) return <Skeleton height={220} />;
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

    const failed = remove.error ?? reorder.error ?? label.error;
    const uploadsOff = settings.data?.settings.uploadsEnabled === false;
    return (
        <>
            {uploadsOff && (
                <Alert>Uploads switch on once the Cloudinary keys are added to the API.</Alert>
            )}
            <MediaGrid
                items={media.map(toGridItem)}
                uploads={uploads.uploads}
                errors={[...uploads.errors, ...(failed ? [errorMessage(failed)] : [])]}
                disabled={uploadsOff || remove.isPending || reorder.isPending}
                onAdd={(files) => void uploads.add(files)}
                onRemove={async (item) => {
                    const confirmed = await confirm({
                        title: `Remove this ${item.kind === "VIDEO" ? "video" : "photo"}?`,
                        message: "It is deleted from the product and from your media storage.",
                        confirmLabel: "Remove",
                        tone: "danger",
                    });
                    if (confirmed) remove.mutate(item.key);
                }}
                onMove={(item, step) => {
                    const ids = media.map((m) => m.id);
                    const from = ids.indexOf(item.key);
                    [ids[from], ids[from + step]] = [ids[from + step]!, ids[from]!];
                    reorder.mutate(ids);
                }}
                onLabel={(item, value) => label.mutate({ id: item.key, label: value })}
            />
        </>
    );
}
