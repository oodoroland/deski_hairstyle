"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { logout } from "@/features/auth/auth-api";
import { useSessionGuard } from "@/features/auth/hooks/use-session-guard";
import { DashboardShell } from "@/features/dashboard/components/dashboard-shell";

export default function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
    const router = useRouter();
    const session = useSessionGuard();
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");

    async function handleLogout() {
        if (isLoggingOut) return;
        setLogoutError("");
        setIsLoggingOut(true);
        try {
            await logout();
            router.replace("/login");
        } catch {
            setLogoutError("Unable to sign out. Please try again.");
            setIsLoggingOut(false);
        }
    }

    if (session.status === "loading") {
        return <main aria-busy="true">Checking your session…</main>;
    }

    if (session.status === "error") {
        return (
            <main role="alert">We couldn&apos;t verify your session. Please reload the page.</main>
        );
    }

    return (
        <DashboardShell
            email={session.user.email}
            onLogout={handleLogout}
            isLoggingOut={isLoggingOut}
            logoutError={logoutError}
        >
            {children}
        </DashboardShell>
    );
}
