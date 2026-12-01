import { z } from "zod";
import { normalizePhone, PHONE_MESSAGE } from "./phone.js";

const name = z.string().trim().min(1, "Required.").max(120, "At most 120 characters.");

const phone = z.string().transform((value, ctx) => {
    const normalized = normalizePhone(value);
    if (!normalized) {
        ctx.addIssue({ code: "custom", message: PHONE_MESSAGE });
        return z.NEVER;
    }
    return normalized;
});

/** Blank means no email. */
const email = z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.union([z.literal(""), z.email("Enter a valid email address.")]))
    .transform((value) => value || null);

/** The customer as entered on an order. */
export const customerInputSchema = z.strictObject({
    name,
    phone,
    email: email.nullish().transform((value) => value ?? null),
});

/** Corrections from the customer page. Phone is who they are, so it must stay unique. */
export const customerUpdateSchema = z
    .strictObject({
        name,
        phone,
        email: email.nullable(),
        address: z.string().trim().max(300, "At most 300 characters."),
    })
    .partial();
export type CustomerUpdate = z.infer<typeof customerUpdateSchema>;

export const CUSTOMER_SORTS = ["name", "orders", "spent", "lastOrder"] as const;
export type CustomerSort = (typeof CUSTOMER_SORTS)[number];

export const customerListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    /** Name or phone. */
    q: z.string().trim().max(120).default(""),
    sort: z.enum(CUSTOMER_SORTS).default("lastOrder"),
    dir: z.enum(["asc", "desc"]).default("desc"),
});
export type CustomerListQuery = z.infer<typeof customerListQuerySchema>;

/**
 * Who counts as a repeat or VIP customer. Business choices, kept in one place:
 * cancelled orders never count, and only completed orders count as spent.
 */
export const REPEAT_MIN_ORDERS = 2;
/** ₦2,000,000. */
export const VIP_MIN_SPENT_KOBO = 200_000_000;
