import type { Metadata } from "next";
import { LoginCard } from "@/features/auth/components/login-card";
import { LoginHero } from "@/features/auth/components/login-hero";
import { PanelCurves } from "@/features/auth/components/panel-curves";
import { getSafeRedirect } from "@/lib/safe-redirect";
import styles from "./login.module.css";

export const metadata: Metadata = {
    title: "Admin Sign In",
    robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
    const { next } = await searchParams;

    return (
        <main className={styles.page}>
            <div className={styles.hero}>
                <LoginHero />
            </div>
            <section className={styles.panel} aria-label="Sign in">
                <PanelCurves className={styles.curve} />
                <LoginCard redirectTo={getSafeRedirect(next)} />
            </section>
        </main>
    );
}
