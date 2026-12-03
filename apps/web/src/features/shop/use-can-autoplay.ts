import { useSyncExternalStore } from "react";

type NetworkInformation = { saveData?: boolean; effectiveType?: string };

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribe(listener: () => void) {
    const query = window.matchMedia(REDUCED_MOTION);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
}

/**
 * Videos start by themselves unless the shopper asked for less motion or
 * is saving data (data saver, or a 2G connection). They can still tap play.
 */
function canAutoplay(): boolean {
    if (window.matchMedia(REDUCED_MOTION).matches) return false;
    const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
    if (connection?.saveData) return false;
    return !["slow-2g", "2g"].includes(connection?.effectiveType ?? "");
}

export function useCanAutoplay(): boolean {
    return useSyncExternalStore(subscribe, canAutoplay, () => false);
}
