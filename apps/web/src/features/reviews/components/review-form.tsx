"use client";

import { useState, type FormEvent } from "react";
import { MessageSquareQuote } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { TextAreaField } from "@/components/ui/textarea-field";
import { TextField } from "@/components/ui/text-field";
import type { Uploaded } from "@/features/catalogue/media/use-media-uploads";
import { ApiError, errorMessage } from "@/lib/api-error";
import { useFieldErrors } from "@/lib/use-field-errors";
import { useCreateReview } from "../review-queries";
import { MAX_NAME, MAX_QUOTE } from "../review-schemas";
import { ReviewMediaField } from "./review-media-field";
import { StylePicker, type PickedStyle } from "./style-picker";
import styles from "./reviews.module.css";

/**
 * Post a review a customer sent you (on WhatsApp, Instagram...): their first
 * name, their words, the photo or video, and optionally the style. It goes on
 * the website when saved.
 */
export function ReviewForm({ open, onClose }: { open: boolean; onClose: () => void }) {
    const create = useCreateReview();
    const [name, setName] = useState("");
    const [quote, setQuote] = useState("");
    const [style, setStyle] = useState<PickedStyle | null>(null);
    const [files, setFiles] = useState<Uploaded[]>([]);
    const { errors, setErrors, clear } = useFieldErrors();

    function close() {
        setName("");
        setQuote("");
        setStyle(null);
        setFiles([]);
        setErrors({});
        create.reset();
        onClose();
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const missing = {
            ...(!name.trim() && { name: "Give the customer's first name." }),
            ...(!quote.trim() && { quote: "Add what they said." }),
            ...(!files.length && { media: "Add the photo or video they sent." }),
        };
        if (Object.keys(missing).length) return setErrors(missing);
        create.mutate(
            {
                name: name.trim(),
                quote: quote.trim(),
                productId: style?.id ?? null,
                media: files.map((f) => ({ kind: f.kind, ...f.upload })),
            },
            {
                onSuccess: close,
                onError: (caught) =>
                    setErrors(
                        caught instanceof ApiError && Object.keys(caught.fields).length
                            ? caught.fields
                            : { form: errorMessage(caught) },
                    ),
            },
        );
    }

    return (
        <Modal
            open={open}
            onClose={close}
            title="Add a customer review"
            description="One a customer sent you, for example on WhatsApp. It shows on your website when you save."
            icon={MessageSquareQuote}
        >
            <form className={styles.form} onSubmit={submit} noValidate>
                <TextField
                    label="Customer's first name"
                    value={name}
                    onChange={(e) => {
                        setName(e.target.value);
                        clear("name");
                    }}
                    maxLength={MAX_NAME}
                    error={errors.name}
                    placeholder="e.g. Ada"
                    autoComplete="off"
                />
                <TextAreaField
                    label="What they said"
                    value={quote}
                    onChange={(e) => {
                        setQuote(e.target.value);
                        clear("quote");
                    }}
                    maxLength={MAX_QUOTE}
                    rows={3}
                    error={errors.quote}
                    placeholder="e.g. The hair is so soft and full! Love it."
                />
                <ReviewMediaField
                    files={files}
                    onChange={(next) => {
                        setFiles(next);
                        clear("media", "upload");
                    }}
                    error={errors.media ?? errors.upload}
                />
                <StylePicker
                    value={style}
                    onChange={(next) => {
                        setStyle(next);
                        clear("productId");
                    }}
                />
                {errors.productId && <Alert>{errors.productId}</Alert>}
                {errors.form && <Alert>{errors.form}</Alert>}
                <div className={styles.formActions}>
                    <Button type="button" variant="secondary" onClick={close}>
                        Cancel
                    </Button>
                    <Button type="submit" isLoading={create.isPending}>
                        Add review
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
