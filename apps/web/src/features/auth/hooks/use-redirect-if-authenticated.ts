"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "../auth-api";

/**
 * On the login page: if the browser already has a valid session, skip the form.
 * Prevents a remembered owner from opening a second session by signing in again.
 * Any failure (401, offline) simply leaves the form in place.
 */
export function useRedirectIfAuthenticated(redirectTo: string) {
    const router = useRouter();

    useEffect(() => {
        const controller = new AbortController();
        getCurrentUser(controller.signal)
            .then(() => router.replace(redirectTo))
            .catch(() => {});
        return () => controller.abort();
    }, [router, redirectTo]);
}
