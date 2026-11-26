import { BrandLogo } from "./brand-logo";
import { LoginForm } from "./login-form";
import styles from "./login-card.module.css";

export function LoginCard({ redirectTo }: { redirectTo: string }) {
    return (
        <div className={styles.card}>
            <BrandLogo />
            <header className={styles.header}>
                <h1 className={styles.title}>Welcome Back</h1>
                <p className={styles.subtitle}>
                    Sign in to your admin account to manage your store.
                </p>
            </header>
            <LoginForm redirectTo={redirectTo} />
        </div>
    );
}
