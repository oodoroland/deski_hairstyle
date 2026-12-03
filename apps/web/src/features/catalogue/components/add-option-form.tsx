"use client";

import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useScrollIntoView } from "@/lib/use-scroll-into-view";
import { useAddOption } from "../catalogue-queries";
import { apiErrors, type FormErrors } from "../form-errors";
import styles from "./catalogue.module.css";

type AddOptionFormProps = {
    productId: string;
    /** How many variants will get the value; 1 = a single version becoming versions. */
    variantCount: number;
    onSaved: () => void;
    onCancel: () => void;
};

/** A new option (e.g. Colour) on every existing variant, each getting the value given here. */
export function AddOptionForm({ productId, variantCount, onSaved, onCancel }: AddOptionFormProps) {
    const addOption = useAddOption();
    const [name, setName] = useState("");
    const [value, setValue] = useState("");
    const [errors, setErrors] = useState<FormErrors>({});
    const isFirstVersion = variantCount === 1;

    const formRef = useScrollIntoView<HTMLFormElement>();

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const missing: FormErrors = {};
        if (!name.trim()) missing.name = "Name the option, e.g. Length.";
        if (!value.trim()) missing.value = "Enter a value.";
        setErrors(missing);
        if (Object.keys(missing).length > 0) return;
        try {
            await addOption.mutateAsync([productId, { name: name.trim(), value: value.trim() }]);
            onSaved();
        } catch (caught) {
            setErrors(apiErrors(caught));
        }
    }

    return (
        <form
            ref={formRef}
            className={`${styles.card} ${styles.stack}`}
            onSubmit={handleSubmit}
            noValidate
        >
            <h3 className={styles.sectionTitle}>
                {isFirstVersion ? "Add versions" : "Add an option"}
            </h3>
            <p className={styles.muted}>
                {isFirstVersion
                    ? "Name what the versions differ by, and what this product is now. Then add the other versions."
                    : `Every current variant (${variantCount}) gets the value you enter. Change any of them afterwards.`}
            </p>
            {errors.form && <Alert>{errors.form}</Alert>}
            <div className={styles.grid}>
                <TextField
                    label="Option name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={40}
                    placeholder="e.g. Length"
                    error={errors.name}
                />
                <TextField
                    label={isFirstVersion ? "This version's value" : "Value for every variant"}
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    maxLength={80}
                    placeholder='e.g. 16"'
                    error={errors.value}
                />
            </div>
            <div className={styles.row}>
                <Button type="submit" icon={Plus} isLoading={addOption.isPending}>
                    Add option
                </Button>
                <Button variant="secondary" icon={X} onClick={onCancel}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}
