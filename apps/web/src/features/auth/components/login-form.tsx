"use client";

import { useRouter } from "next/navigation";
import { CircleAlert, LogIn, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { PasswordField } from "@/components/ui/password-field";
import { TextField } from "@/components/ui/text-field";
import { useLoginForm } from "../hooks/use-login-form";
import { useRedirectIfAuthenticated } from "../hooks/use-redirect-if-authenticated";
import styles from "./login-form.module.css";

type LoginFormProps = {
    /** Already-sanitized same-origin path (see lib/safe-redirect). */
    redirectTo: string;
};

export function LoginForm({ redirectTo }: LoginFormProps) {
    const router = useRouter();
    useRedirectIfAuthenticated(redirectTo);
    const { values, fieldErrors, formError, isSubmitting, setField, handleSubmit } = useLoginForm({
        onSuccess: () => router.replace(redirectTo),
    });

    return (
        <form className={styles.form} onSubmit={handleSubmit} noValidate aria-label="Sign in">
            <TextField
                label="Email Address"
                icon={Mail}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Enter your email"
                value={values.email}
                onChange={(event) => setField("email", event.target.value)}
                error={fieldErrors.email}
                disabled={isSubmitting}
                required
            />

            <PasswordField
                label="Password"
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={values.password}
                onChange={(event) => setField("password", event.target.value)}
                error={fieldErrors.password}
                disabled={isSubmitting}
                required
            />

            <Checkbox
                label="Remember me"
                name="rememberMe"
                checked={values.rememberMe}
                onChange={(event) => setField("rememberMe", event.target.checked)}
                disabled={isSubmitting}
            />

            {formError && (
                <div className={styles.alert} role="alert">
                    <CircleAlert size={18} aria-hidden />
                    <span>{formError}</span>
                </div>
            )}

            <Button
                size="lg"
                type="submit"
                icon={LogIn}
                isLoading={isSubmitting}
                fullWidth
                className={styles.submit}
            >
                {isSubmitting ? "Signing in…" : "Sign In"}
            </Button>
        </form>
    );
}
