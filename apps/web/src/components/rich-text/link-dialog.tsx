"use client";

import { useId, useState, type FormEvent } from "react";
import { Check, Link } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { TextField } from "@/components/ui/text-field";

type LinkDialogProps = {
    /** The link being edited, or undefined when adding one. */
    current: string | undefined;
    /** Turns what was typed into a safe link, or null if it is not a web or email address. */
    normalize: (input: string) => string | null;
    onSave: (href: string) => void;
    onRemove: () => void;
    onClose: () => void;
};

/** Add, change or remove a link on the selected text. */
export function LinkDialog({ current, normalize, onSave, onRemove, onClose }: LinkDialogProps) {
    const [value, setValue] = useState(current ?? "");
    const [error, setError] = useState<string>();
    const formId = useId();

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const href = normalize(value);
        if (!href) return setError("Enter a web address, e.g. deskihair.com, or an email link.");
        onSave(href);
    }

    return (
        <Modal
            open
            onClose={onClose}
            title={current ? "Edit link" : "Add a link"}
            description="The selected text opens this address."
            icon={Link}
            footer={
                <>
                    {current && (
                        <Button variant="secondary" onClick={onRemove}>
                            Remove link
                        </Button>
                    )}
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="submit" form={formId} icon={Check}>
                        Save link
                    </Button>
                </>
            }
        >
            <form id={formId} onSubmit={handleSubmit} noValidate>
                <TextField
                    label="Link address"
                    value={value}
                    onChange={(event) => {
                        setValue(event.target.value);
                        setError(undefined);
                    }}
                    placeholder="e.g. deskihair.com/wigs"
                    inputMode="url"
                    error={error}
                    data-autofocus
                />
            </form>
        </Modal>
    );
}
