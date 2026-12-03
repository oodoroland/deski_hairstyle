"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ApiError } from "@/lib/api-error";
import { getCurrentUser } from "../auth-api";
import type { AuthUser } from "../auth-schemas";

type SessionState =
    { status: "loading" } | { status: "authenticated"; user: AuthUser } | { status: "error" };

/**
 * Client-side guard for dashboard routes. UX only: the API enforces
 * authentication on every request (ADR-001).
 */
export function useSessionGuard(): SessionState {
    const router = useRouter();
    const pathname = usePathname();
    const pathRef = useRef(pathname);
    const [state, setState] = useState<SessionState>({ status: "loading" });

    useEffect(() => {
        pathRef.current = pathname;
    });

    // Checked once per dashboard visit, not on every navigation inside it: re-checking
    // would unmount the page on each click. Expired sessions surface as 401s on the
    // next API call (the query client redirects on any 401).
    useEffect(() => {
        const controller = new AbortController();

        getCurrentUser(controller.signal)
            .then(({ user }) => setState({ status: "authenticated", user }))
            .catch((error: unknown) => {
                if (controller.signal.aborted) return;
                if (error instanceof ApiError && error.isUnauthorized) {
                    router.replace(`/login?next=${encodeURIComponent(pathRef.current)}`);
                    return;
                }
                setState({ status: "error" });
            });

        return () => controller.abort();
    }, [router]);

    return state;
}
