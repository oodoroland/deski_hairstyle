"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { catalogueKeys } from "../catalogue-queries";
import { deleteMedia, listMedia, reorderMedia, setMediaLabel } from "./media-api";

const PROCESSING_POLL_MS = 5000;

export const mediaKey = (productId: string) =>
    [...catalogueKeys.product(productId), "media"] as const;

/** Asks again every few seconds while a video is converting, then stops. */
export function useProductMedia(productId: string) {
    return useQuery({
        queryKey: mediaKey(productId),
        queryFn: ({ signal }) => listMedia(productId, signal),
        refetchInterval: (query) =>
            query.state.data?.media.some((item) => item.status === "PROCESSING")
                ? PROCESSING_POLL_MS
                : false,
    });
}

/** Every change returns the new list; it replaces the cache and refreshes product lists. */
export function useMediaChange<TArg>(
    productId: string,
    change: (arg: TArg) => ReturnType<typeof listMedia>,
) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (arg: TArg) => change(arg),
        onSuccess: (data) => {
            queryClient.setQueryData(mediaKey(productId), data);
            return queryClient.invalidateQueries({
                queryKey: catalogueKeys.products(),
                refetchType: "none",
            });
        },
    });
}

export const useDeleteMedia = (productId: string) =>
    useMediaChange(productId, (mediaId: string) => deleteMedia(productId, mediaId));
export const useReorderMedia = (productId: string) =>
    useMediaChange(productId, (ids: string[]) => reorderMedia(productId, ids));
export const useLabelMedia = (productId: string) =>
    useMediaChange(productId, ({ id, label }: { id: string; label: string }) =>
        setMediaLabel(productId, id, label),
    );
