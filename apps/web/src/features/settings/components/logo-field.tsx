"use client";

import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api-error";
import { uploadFile } from "@/lib/cloudinary-upload";
import { removeLogo, setLogo } from "../settings-api";
import { settingsKeys } from "../settings-queries";
import type { Settings } from "../settings-schemas";
import styles from "./settings.module.css";

const MAX_BYTES = 2 * 1024 * 1024;
const ACCEPT = "image/png,image/jpeg,image/webp";

/**
 * The shop logo, saved as soon as it is chosen (not with the form). Used on
 * the website and as the watermark. Best as a PNG with a transparent background.
 */
export function LogoField({ settings }: { settings: Settings }) {
    const queryClient = useQueryClient();
    const toast = useToast();
    const confirm = useConfirm();
    const inputRef = useRef<HTMLInputElement>(null);
    const [error, setError] = useState("");
    const save = useMutation({
        mutationFn: async (file: File | null) =>
            file ? setLogo(await uploadFile(file, "logo")) : removeLogo(),
        onSuccess: (data, file) => {
            queryClient.setQueryData(settingsKeys.all, data);
            toast.success(file ? "Logo saved" : "Logo removed");
        },
        onError: (caught) => setError(errorMessage(caught)),
    });

    function choose(file: File | undefined) {
        setError("");
        if (!file) return;
        if (!ACCEPT.split(",").includes(file.type)) {
            return setError("Use a PNG, JPG or WebP image.");
        }
        if (file.size > MAX_BYTES) return setError("The logo must be 2 MB or smaller.");
        save.mutate(file);
    }

    async function handleRemove() {
        const confirmed = await confirm({
            title: "Remove the logo?",
            message:
                "The website and the watermark use your shop name instead until you upload another.",
            confirmLabel: "Remove logo",
            tone: "danger",
        });
        if (confirmed) save.mutate(null);
    }

    return (
        <div className={styles.logoField}>
            <div className={styles.logoBox}>
                {settings.logoUrl ? (
                    // Cloudinary already serves it sized and in the best format.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={settings.logoUrl} alt={`${settings.name} logo`} />
                ) : (
                    <span aria-hidden>{settings.name.slice(0, 1)}</span>
                )}
            </div>
            <div className={styles.logoText}>
                <p className={styles.label}>Logo</p>
                {settings.uploadsEnabled ? (
                    <p className={styles.muted}>
                        PNG with a transparent background works best, up to 2 MB. Also used as your
                        watermark.
                    </p>
                ) : (
                    <p className={styles.muted}>
                        Uploads switch on once the Cloudinary keys are added to the API.
                    </p>
                )}
                {error && (
                    <p role="alert" className={styles.error}>
                        {error}
                    </p>
                )}
                <div className={styles.logoActions}>
                    <input
                        ref={inputRef}
                        type="file"
                        accept={ACCEPT}
                        className="visually-hidden"
                        tabIndex={-1}
                        aria-label="Choose a logo file"
                        onChange={(event) => {
                            choose(event.target.files?.[0]);
                            event.target.value = "";
                        }}
                    />
                    <Button
                        variant="secondary"
                        size="sm"
                        icon={ImagePlus}
                        isLoading={save.isPending && save.variables !== null}
                        disabled={!settings.uploadsEnabled || save.isPending}
                        onClick={() => inputRef.current?.click()}
                    >
                        {settings.logoUrl ? "Replace logo" : "Upload logo"}
                    </Button>
                    {settings.logoUrl && (
                        <Button
                            variant="secondary"
                            size="sm"
                            icon={Trash2}
                            isLoading={save.isPending && save.variables === null}
                            disabled={save.isPending}
                            onClick={handleRemove}
                        >
                            Remove
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
