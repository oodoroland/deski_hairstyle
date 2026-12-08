"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { logout } from "@/features/auth/auth-api";
import { useSessionGuard } from "@/features/auth/hooks/use-session-guard";
import { BrandLoader } from "@/components/ui/brand-loader/brand-loader";
import { DashboardShell } from "@/features/dashboard/components/dashboard-shell";
import { ConfirmProvider } from "@/components/ui/confirm-dialog";
import { ToastProvider } from "@/components/ui/toast";
import { QueryProvider } from "@/lib/query-provider";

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
        return <BrandLoader label="Checking your session" />;
    }

    if (session.status === "error") {
        return (
            <main role="alert">We couldn&apos;t verify your session. Please reload the page.</main>
        );
    }

    // The data cache lives here: signing out leaves this layout for /login,
    // which unmounts the provider and discards every cached response.
    return (
        <QueryProvider>
            {/* Toasts live here so a message survives the page change after a save. */}
            <ToastProvider>
                <ConfirmProvider>
                    <DashboardShell
                        email={session.user.email}
                        onLogout={handleLogout}
                        isLoggingOut={isLoggingOut}
                        logoutError={logoutError}
                    >
                        {children}
                    </DashboardShell>
                </ConfirmProvider>
            </ToastProvider>
        </QueryProvider>
    );
}
