"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ApiError } from "./api-error";

export type ResourceState<T> =
    { status: "loading" } | { status: "ready"; data: T } | { status: "error"; message: string };

/**
 * Loads data for a dashboard screen. Reloads when `key` changes or `reload()`
 * is called; aborts stale requests. A 401 means the session ended, so the
 * user is sent to sign in and brought back afterwards.
 */
export function useApiResource<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
    const router = useRouter();
    const pathname = usePathname();
    const loadRef = useRef(load);
    const pathRef = useRef(pathname);
    const [state, setState] = useState<ResourceState<T>>({ status: "loading" });
    const [version, setVersion] = useState(0);

    useEffect(() => {
        loadRef.current = load;
        pathRef.current = pathname;
    });

    useEffect(() => {
        const controller = new AbortController();
        loadRef
            .current(controller.signal)
            .then((data) => setState({ status: "ready", data }))
            .catch((error: unknown) => {
                if (controller.signal.aborted) return;
                if (error instanceof ApiError && error.isUnauthorized) {
                    router.replace(`/login?next=${encodeURIComponent(pathRef.current)}`);
                    return;
                }
                const message = error instanceof ApiError ? error.message : "Something went wrong.";
                setState({ status: "error", message });
            });
        return () => controller.abort();
    }, [key, version, router]);

    const reload = useCallback(() => setVersion((v) => v + 1), []);
    return { state, reload };
}
