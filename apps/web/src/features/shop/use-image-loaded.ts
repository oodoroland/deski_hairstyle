"use client";

import { useCallback, useState } from "react";

/**
 * Whether the <img> given `imgProps` has finished loading (or failed: there is
 * nothing more to wait for). The ref catches a photo that arrived before React
 * hydrated, whose load event was missed. Keyed by src, so a new photo starts
 * as not loaded.
 */
export function useImageLoaded(src: string | null) {
    const [doneSrc, setDoneSrc] = useState<string | null>(null);
    const done = useCallback(() => setDoneSrc(src), [src]);
    const ref = useCallback(
        (img: HTMLImageElement | null) => {
            if (img?.complete) setDoneSrc(src);
        },
        [src],
    );
    return {
        isLoaded: src !== null && doneSrc === src,
        imgProps: { ref, onLoad: done, onError: done },
    };
}
