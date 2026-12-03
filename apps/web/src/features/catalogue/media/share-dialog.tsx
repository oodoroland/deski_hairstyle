"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Copy, Download, Share2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { TextAreaField } from "@/components/ui/textarea-field";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api-error";
import { downloadShareFile, getShareKit, type ShareKit } from "./share-api";
import styles from "./share-dialog.module.css";

type ShareDialogProps = { productId: string; productName: string; onClose: () => void };

type Prepared =
    | { state: "loading"; percent: number }
    | { state: "ready"; file: File; objectUrl: string }
    | { state: "failed" };

/** Can this browser share files (phones, mostly)? Checked with a sample of the real type. */
function canShareFiles(mimeType: string): boolean {
    if (typeof navigator === "undefined" || !navigator.canShare) return false;
    return navigator.canShare({ files: [new File([], "x", { type: mimeType })] });
}

/**
 * Share a product to a WhatsApp or Instagram status from the dashboard: the
 * status-ready file, a caption with the link, and download or copy fallbacks
 * on a laptop. The file is fetched when this opens, so Share opens the
 * phone's share sheet at once (browsers allow it only right after a tap).
 */
export function ShareDialog({ productId, productName, onClose }: ShareDialogProps) {
    const kit = useQuery({
        queryKey: ["share", productId],
        queryFn: ({ signal }) => getShareKit(productId, signal),
        staleTime: 0,
    });
    const [caption, setCaption] = useState<string | null>(null);
    const text = caption ?? kit.data?.caption ?? "";

    return (
        <Modal
            open
            onClose={onClose}
            title="Share to status"
            description={`${productName}: post it to your WhatsApp or Instagram status, or send it in a chat.`}
            icon={Share2}
        >
            {kit.isPending ? (
                <Skeleton height={320} />
            ) : kit.isError ? (
                <Alert>{errorMessage(kit.error)}</Alert>
            ) : (
                <ShareBody
                    kit={kit.data}
                    caption={text}
                    onCaption={setCaption}
                    productName={productName}
                />
            )}
        </Modal>
    );
}

function ShareBody({
    kit,
    caption,
    onCaption,
    productName,
}: {
    kit: ShareKit;
    caption: string;
    onCaption: (value: string) => void;
    productName: string;
}) {
    const toast = useToast();
    const [prepared, setPrepared] = useState<Prepared>({ state: "loading", percent: 0 });
    const file = kit.file;

    useEffect(() => {
        if (!file) return;
        const controller = new AbortController();
        let objectUrl = "";
        downloadShareFile(
            file,
            (percent) => setPrepared({ state: "loading", percent }),
            controller.signal,
        )
            .then((ready) => {
                objectUrl = URL.createObjectURL(ready);
                setPrepared({ state: "ready", file: ready, objectUrl });
            })
            .catch(() => {
                if (!controller.signal.aborted) setPrepared({ state: "failed" });
            });
        return () => {
            controller.abort();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [file]);

    async function copyCaption(quiet = false) {
        try {
            await navigator.clipboard.writeText(caption);
            if (!quiet) toast.success("Caption copied", "Paste it with your post.");
        } catch {
            if (!quiet) toast.error("Could not copy", "Select the caption and copy it yourself.");
        }
    }

    async function share() {
        if (prepared.state !== "ready") return;
        // WhatsApp often drops the text on statuses: keep it on the clipboard to paste.
        await copyCaption(true);
        try {
            await navigator.share({ files: [prepared.file], text: caption, title: productName });
        } catch (caught) {
            if ((caught as Error).name !== "AbortError") {
                toast.error(
                    "Could not open sharing",
                    "Download the file and post it from your gallery.",
                );
            }
        }
    }

    const shareable = file && prepared.state === "ready" && canShareFiles(file.mimeType);
    return (
        <div className={styles.body}>
            {!kit.isPublic && (
                <Alert>
                    This product is not on the website yet, so the link will not open for customers.
                    Publish it first.
                </Alert>
            )}
            {file ? (
                <div className={styles.preview}>
                    {file.kind === "VIDEO" ? (
                        <video
                            src={prepared.state === "ready" ? prepared.objectUrl : undefined}
                            poster={file.previewUrl}
                            muted
                            autoPlay
                            loop
                            playsInline
                            aria-label="Status video preview"
                        />
                    ) : (
                        // Cloudinary status card.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={file.previewUrl} alt="Status card preview" />
                    )}
                    {prepared.state === "loading" && (
                        <span className={styles.progress} role="status">
                            Preparing {file.kind === "VIDEO" ? "video" : "image"}…{" "}
                            {prepared.percent ? `${prepared.percent}%` : ""}
                        </span>
                    )}
                </div>
            ) : (
                <p className={styles.muted}>
                    Add a photo or video on the Media step to share a picture too. The caption and
                    link can be shared now.
                </p>
            )}
            {prepared.state === "failed" && (
                <Alert>
                    The file could not be prepared. Check your connection, or copy the caption and
                    share the link.
                </Alert>
            )}
            <TextAreaField
                label="Caption"
                value={caption}
                onChange={(event) => onCaption(event.target.value)}
                rows={5}
                maxLength={1000}
            />
            <div className={styles.actions}>
                <Button variant="secondary" icon={Copy} onClick={() => copyCaption()}>
                    Copy caption
                </Button>
                {file && (
                    <a
                        className={styles.download}
                        href={prepared.state === "ready" ? prepared.objectUrl : file.url}
                        download={file.filename}
                        target={prepared.state === "ready" ? undefined : "_blank"}
                        rel="noreferrer"
                    >
                        <Download size={18} aria-hidden /> Download
                    </a>
                )}
                {(shareable || !file) &&
                    typeof navigator !== "undefined" &&
                    "share" in navigator && (
                        <Button
                            icon={Share2}
                            onClick={
                                file
                                    ? share
                                    : () =>
                                          navigator
                                              .share({ text: caption, title: productName })
                                              .catch(() => undefined)
                            }
                            data-autofocus
                        >
                            Share
                        </Button>
                    )}
            </div>
            {file && !shareable && prepared.state === "ready" && (
                <p className={styles.muted}>
                    On a computer, download the file and post it from your phone, or open this page
                    on your phone to share straight away.
                </p>
            )}
        </div>
    );
}
