"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api-error";
import { useFieldErrors } from "@/lib/use-field-errors";
import { parseNairaToKobo } from "@/lib/money";
import { useCreateOrder } from "./order-queries";
import type { DeliveryMethod, OrderSource } from "./order-schemas";

/** One line of the order being built. Price and availability are as shown when it was added. */
export type OrderLine = {
    variantId: string;
    productName: string;
    variantLabel: string;
    sku: string;
    priceKobo: number;
    available: number;
    quantity: number;
};

export type OrderFormErrors = Partial<Record<string, string>>;

/** API field paths to the form's fields: "customer.phone" is "phone", "items.0.variantId" is "items". */
function formField(path: string): string {
    if (path.startsWith("customer.")) return path.slice("customer.".length);
    if (path.startsWith("items")) return "items";
    if (path === "discountKobo") return "discount";
    if (path === "deliveryFeeKobo") return "deliveryFee";
    return path;
}

function apiErrors(error: unknown): OrderFormErrors {
    if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        const errors: OrderFormErrors = {};
        for (const [path, message] of Object.entries(error.fields)) {
            errors[formField(path)] ??= message;
        }
        return errors;
    }
    return {
        form: error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
    };
}

/** Blank means none; otherwise naira as typed. */
const optionalKobo = (value: string) => (value.trim() === "" ? 0 : parseNairaToKobo(value));

/** All create-order state and submission. The components only lay it out. */
export function useOrderForm() {
    const router = useRouter();
    const createOrder = useCreateOrder();
    const [phone, setPhone] = useState("");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [source, setSource] = useState<OrderSource>("WHATSAPP");
    const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("PICKUP");
    const [deliveryAddress, setDeliveryAddress] = useState("");
    const [lines, setLines] = useState<OrderLine[]>([]);
    const [discount, setDiscount] = useState("");
    const [deliveryFee, setDeliveryFee] = useState("");
    const [note, setNote] = useState("");
    const { errors, setErrors, clear } = useFieldErrors<OrderFormErrors>();
    // Stays true after success until navigation, so the button cannot be pressed twice.
    const [isSaving, setIsSaving] = useState(false);

    const subtotalKobo = lines.reduce((sum, line) => sum + line.priceKobo * line.quantity, 0);
    const discountKobo = optionalKobo(discount);
    const isDelivery = deliveryMethod === "DELIVERY";
    // A fee typed before switching to pickup is kept on screen but not charged.
    const deliveryFeeKobo = isDelivery ? optionalKobo(deliveryFee) : 0;
    const totalKobo = subtotalKobo - (discountKobo ?? 0) + (deliveryFeeKobo ?? 0);

    const clearing =
        <T>(setter: (value: T) => void, field: string) =>
        (value: T) => {
            setter(value);
            clear(field);
        };

    function addLine(line: Omit<OrderLine, "quantity">) {
        setLines((current) =>
            current.some((l) => l.variantId === line.variantId)
                ? current
                : [...current, { ...line, quantity: 1 }],
        );
        clear("items");
    }
    function setQuantity(variantId: string, quantity: number) {
        setLines((current) =>
            current.map((line) => (line.variantId === variantId ? { ...line, quantity } : line)),
        );
        clear("items");
    }
    function removeLine(variantId: string) {
        setLines((current) => current.filter((line) => line.variantId !== variantId));
        clear("items");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        const found: OrderFormErrors = {};
        if (!name.trim()) found.name = "Enter the customer's name.";
        if (phone.replace(/\D/g, "").length < 10)
            found.phone = "Enter the customer's phone number.";
        if (lines.length === 0) found.items = "Add at least one item.";
        if (isDelivery && !deliveryAddress.trim()) {
            found.deliveryAddress = "Enter the delivery address.";
        }
        const tooMany = lines.find((line) => line.quantity > line.available);
        if (tooMany) {
            found.items = `Only ${tooMany.available} of ${tooMany.productName} (${tooMany.variantLabel}) available.`;
        }
        if (discountKobo === null) found.discount = "Enter an amount like 2000 or 2000.50.";
        else if (discountKobo > subtotalKobo)
            found.discount = "The discount cannot be more than the items.";
        if (deliveryFeeKobo === null) found.deliveryFee = "Enter an amount like 2000 or 2000.50.";
        setErrors(found);
        if (Object.keys(found).length > 0) return;

        setIsSaving(true);
        try {
            const { order } = await createOrder.mutateAsync({
                customer: { name: name.trim(), phone, email: email.trim() },
                source,
                items: lines.map(({ variantId, quantity }) => ({ variantId, quantity })),
                deliveryMethod,
                deliveryAddress: isDelivery ? deliveryAddress.trim() : "",
                discountKobo: discountKobo ?? 0,
                deliveryFeeKobo: deliveryFeeKobo ?? 0,
                note: note.trim(),
            });
            router.push(`/dashboard/orders/${order.id}`);
        } catch (caught) {
            setErrors(apiErrors(caught));
            setIsSaving(false);
        }
    }

    return {
        fields: {
            phone,
            name,
            email,
            source,
            deliveryMethod,
            deliveryAddress,
            lines,
            discount,
            deliveryFee,
            note,
        },
        set: {
            phone: clearing(setPhone, "phone"),
            name: clearing(setName, "name"),
            email: clearing(setEmail, "email"),
            source: setSource,
            deliveryMethod: clearing(setDeliveryMethod, "deliveryAddress"),
            deliveryAddress: clearing(setDeliveryAddress, "deliveryAddress"),
            discount: clearing(setDiscount, "discount"),
            deliveryFee: clearing(setDeliveryFee, "deliveryFee"),
            note: setNote,
            addLine,
            setQuantity,
            removeLine,
        },
        totals: { subtotalKobo, discountKobo, deliveryFeeKobo, totalKobo },
        errors,
        isSaving,
        isDirty: !isSaving && Boolean(phone || name || lines.length || note),
        handleSubmit,
    };
}
