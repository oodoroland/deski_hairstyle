"use client";

import { useState, type FormEvent } from "react";
import { Save, X } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/textarea-field";
import { TextField } from "@/components/ui/text-field";
import { ApiError, errorMessage } from "@/lib/api-error";
import { useUpdateCustomer } from "../order-queries";
import { formatPhone, type Customer } from "../order-schemas";
import styles from "./customer-view.module.css";

type Errors = Partial<Record<"name" | "phone" | "email" | "address" | "form", string>>;

/** Correct a customer's details. Past orders keep the details they were placed with. */
export function CustomerEditForm({ customer, onDone }: { customer: Customer; onDone: () => void }) {
    const update = useUpdateCustomer(customer.id);
    const [name, setName] = useState(customer.name);
    const [phone, setPhone] = useState(formatPhone(customer.phone));
    const [email, setEmail] = useState(customer.email ?? "");
    const [address, setAddress] = useState(customer.address);
    const [errors, setErrors] = useState<Errors>({});

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!name.trim()) return setErrors({ name: "Enter the customer's name." });
        setErrors({});
        try {
            await update.mutateAsync({
                name: name.trim(),
                phone,
                email: email.trim() || null,
                address: address.trim(),
            });
            onDone();
        } catch (caught) {
            setErrors(
                caught instanceof ApiError && Object.keys(caught.fields).length > 0
                    ? (caught.fields as Errors)
                    : { form: errorMessage(caught) },
            );
        }
    }

    return (
        <form className={styles.cardBody} onSubmit={handleSubmit} noValidate>
            {errors.form && <Alert>{errors.form}</Alert>}
            <TextField
                label="Name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={120}
                error={errors.name}
                required
            />
            <TextField
                label="Phone number"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                error={errors.phone}
                required
            />
            <TextField
                label="Email (optional)"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                error={errors.email}
            />
            <TextAreaField
                label="Delivery address (optional)"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                maxLength={300}
                rows={2}
                error={errors.address}
            />
            <p className={styles.muted}>Past orders keep the details they were placed with.</p>
            <div className={styles.formActions}>
                <Button type="submit" icon={Save} isLoading={update.isPending}>
                    Save details
                </Button>
                <Button variant="secondary" icon={X} onClick={onDone}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}
