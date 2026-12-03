"use client";

import { useState, type FormEvent } from "react";
import { login } from "../auth-api";
import { loginFormSchema, type LoginFormValues } from "../auth-schemas";
import { getLoginErrorMessage } from "../login-error-message";

type FieldErrors = Partial<Record<"email" | "password", string>>;

const initialValues: LoginFormValues = { email: "", password: "", rememberMe: false };

function toFieldErrors(issues: { path: PropertyKey[]; message: string }[]): FieldErrors {
    const errors: FieldErrors = {};
    for (const issue of issues) {
        const field = issue.path[0];
        if ((field === "email" || field === "password") && !errors[field]) {
            errors[field] = issue.message;
        }
    }
    return errors;
}

export function useLoginForm({ onSuccess }: { onSuccess: () => void }) {
    const [values, setValues] = useState<LoginFormValues>(initialValues);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    function setField<K extends keyof LoginFormValues>(field: K, value: LoginFormValues[K]) {
        setValues((current) => ({ ...current, [field]: value }));
        // Clear stale feedback as soon as the user corrects the input.
        if (field === "email" || field === "password") {
            setFieldErrors((current) => ({ ...current, [field]: undefined }));
        }
        setFormError("");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSubmitting) return;

        const parsed = loginFormSchema.safeParse(values);
        if (!parsed.success) {
            setFieldErrors(toFieldErrors(parsed.error.issues));
            return;
        }

        setFieldErrors({});
        setFormError("");
        setIsSubmitting(true);

        try {
            await login(parsed.data);
            // Stay in the submitting state while the router navigates away.
            onSuccess();
        } catch (error) {
            setFormError(getLoginErrorMessage(error));
            setValues((current) => ({ ...current, password: "" }));
            setIsSubmitting(false);
        }
    }

    return { values, fieldErrors, formError, isSubmitting, setField, handleSubmit };
}
