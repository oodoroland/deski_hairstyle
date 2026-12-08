"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TextAreaField } from "@/components/ui/textarea-field";
import { TextField } from "@/components/ui/text-field";
import type { Uploaded } from "@/features/catalogue/media/use-media-uploads";
import { useShop } from "@/features/shop/shop-context";
import { ApiError, errorMessage } from "@/lib/api-error";
import { useFieldErrors } from "@/lib/use-field-errors";
import { linkSignaturePath, sendBuyerReview, type ReviewLink } from "../review-link-api";
import { MAX_NAME, MAX_QUOTE } from "../review-schemas";
import { ReviewMediaField } from "./review-media-field";
import styles from "./buyer-review.module.css";

/**
 * What a buyer fills in from their review link: photos or a video, their
 * words, their first name and consent. It then waits for the owner's approval.
 */
export function BuyerReviewForm({ token, link }: { token: string; link: ReviewLink }) {
    const { shop } = useShop();
    const [name, setName] = useState(link.firstName.slice(0, MAX_NAME));
    const [quote, setQuote] = useState("");
    const [files, setFiles] = useState<Uploaded[]>([]);
    const [consent, setConsent] = useState(false);
    const [sending, setSending] = useState(false);
    const [sentAs, setSentAs] = useState<string | null>(null);
    const { errors, setErrors, clear } = useFieldErrors();

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const missing = {
            ...(!files.length && { media: "Add a photo or video of you in it." }),
            ...(!quote.trim() && { quote: "Tell us, in a few words, how you feel in it." }),
            ...(!name.trim() && { name: "Add your first name." }),
            ...(!consent && { consent: "Tick the box so we can share your look." }),
        };
        if (Object.keys(missing).length) return setErrors(missing);
        setSending(true);
        try {
            await sendBuyerReview(token, {
                name: name.trim(),
                quote: quote.trim(),
                consent,
                media: files.map((f) => ({ kind: f.kind, ...f.upload })),
            });
            setSentAs(name.trim());
            window.scrollTo({ top: 0 });
        } catch (caught) {
            setErrors(
                caught instanceof ApiError && Object.keys(caught.fields).length
                    ? caught.fields
                    : { form: errorMessage(caught) },
            );
        } finally {
            setSending(false);
        }
    }

    if (sentAs !== null) {
        return (
            <div className={styles.done} role="status">
                <CircleCheck size={40} aria-hidden />
                <h1 className={styles.title}>Thank you, {sentAs}!</h1>
                <p className={styles.lead}>
                    You just made our day. Your photos and words mean a lot to us, and to everyone
                    choosing their next look.
                </p>
                <Link href="/styles" className={styles.shopLink}>
                    See more styles
                </Link>
            </div>
        );
    }

    return (
        <>
            <header className={styles.intro}>
                <p className={styles.eyebrow}>From all of us at {shop.name}</p>
                <h1 className={styles.title}>
                    How did it turn out{link.firstName ? `, ${link.firstName}` : ""}?
                </h1>
                <p className={styles.lead}>
                    We think about every customer long after the hair leaves our hands. A photo of
                    you in your {link.style ? <strong>{link.style.name}</strong> : "new hair"} would
                    make our day, and a few words from you help the next person choose with
                    confidence.
                </p>
            </header>
            <form className={styles.card} onSubmit={submit} noValidate>
                <ReviewMediaField
                    files={files}
                    onChange={(next) => {
                        setFiles(next);
                        clear("media", "upload");
                    }}
                    error={errors.media ?? errors.upload}
                    signaturePath={linkSignaturePath(token)}
                    hint="A mirror selfie is perfect. Up to three photos, or one video of up to 60 seconds."
                />
                <TextAreaField
                    label="How does it make you feel?"
                    value={quote}
                    onChange={(e) => {
                        setQuote(e.target.value);
                        clear("quote");
                    }}
                    maxLength={MAX_QUOTE}
                    showCount
                    rows={4}
                    error={errors.quote}
                    placeholder="e.g. I felt so confident at my sister's wedding. Everyone asked where I got it!"
                />
                <TextField
                    label="Your first name"
                    value={name}
                    onChange={(e) => {
                        setName(e.target.value);
                        clear("name");
                    }}
                    maxLength={MAX_NAME}
                    error={errors.name}
                    hint="Only your first name is shown, never your number."
                    autoComplete="given-name"
                />
                <div className={styles.consent}>
                    <Checkbox
                        label={`Yes, ${shop.name} can share my photos, words and first name on its website.`}
                        checked={consent}
                        onChange={(e) => {
                            setConsent(e.target.checked);
                            clear("consent");
                        }}
                    />
                    {errors.consent && <Alert>{errors.consent}</Alert>}
                </div>
                {errors.form && <Alert>{errors.form}</Alert>}
                <Button type="submit" size="lg" fullWidth isLoading={sending}>
                    Share my look
                </Button>
            </form>
        </>
    );
}
