"use client";

import { useEffect } from "react";

/**
 * Asks before closing or reloading the tab while there are unsaved changes.
 * In-app link navigation is not intercepted (the App Router has no hook for it).
 */
export function useUnsavedChangesWarning(isDirty: boolean) {
    useEffect(() => {
        if (!isDirty) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [isDirty]);
}
