"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/toast";
import { ApiError, errorMessage } from "@/lib/api-error";
import { useUnsavedChangesWarning } from "@/lib/use-unsaved-changes-warning";
import { getSettings, updateSettings } from "./settings-api";
import type { SettingsChanges } from "./settings-schemas";

export const settingsKeys = { all: ["settings"] as const };

export function useSettings() {
    return useQuery({
        queryKey: settingsKeys.all,
        queryFn: ({ signal }) => getSettings(signal),
    });
}

/**
 * One settings card: a draft of its own fields, whether it differs from what
 * is saved, and a save that sends only those fields. A successful save drops
 * the draft, so the card shows what the API stored, which may be tidied (a
 * phone number typed as 0803... is shown as +234 803...), even when the stored
 * value did not change.
 */
export function useSettingsSection<T extends SettingsChanges>(saved: T, section: string) {
    const queryClient = useQueryClient();
    const toast = useToast();
    // Null: nothing edited since the last save, show the saved values.
    const [edits, setEdits] = useState<T | null>(null);
    const draft = edits ?? saved;
    const [errors, setErrors] = useState<Record<string, string>>({});
    const update = useMutation({
        mutationFn: (changes: SettingsChanges) => updateSettings(changes),
        onSuccess: (data) => {
            queryClient.setQueryData(settingsKeys.all, data);
            toast.success(`${section} saved`);
        },
    });
    const isDirty = JSON.stringify(draft) !== JSON.stringify(saved);
    useUnsavedChangesWarning(isDirty);

    function set<K extends keyof T>(key: K, value: T[K]) {
        setEdits((current) => ({ ...(current ?? saved), [key]: value }));
        setErrors((current) => {
            const { [key as string]: _cleared, form: _form, ...rest } = current;
            return rest;
        });
    }

    async function save() {
        setErrors({});
        try {
            await update.mutateAsync(draft);
            setEdits(null);
        } catch (caught) {
            const fields = caught instanceof ApiError ? caught.fields : {};
            setErrors(Object.keys(fields).length ? fields : { form: errorMessage(caught) });
        }
    }

    function reset() {
        setEdits(null);
        setErrors({});
    }

    return { draft, set, errors, isDirty, isSaving: update.isPending, save, reset };
}
