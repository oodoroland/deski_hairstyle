"use client";

import { useEffect, useState } from "react";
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
    const [state, setState] = useState<SessionState>({ status: "loading" });

    useEffect(() => {
        const controller = new AbortController();

        getCurrentUser(controller.signal)
            .then(({ user }) => setState({ status: "authenticated", user }))
            .catch((error: unknown) => {
                if (controller.signal.aborted) return;
                if (error instanceof ApiError && error.isUnauthorized) {
                    router.replace(`/login?next=${encodeURIComponent(pathname)}`);
                    return;
                }
                setState({ status: "error" });
            });

        return () => controller.abort();
    }, [router, pathname]);

    return state;
}
