import { z } from "zod";
import { MAX_PRICE_KOBO } from "../catalogue/catalogue-schemas.js";
import { customerInputSchema } from "../customers/customer-schemas.js";

export const ORDER_SOURCES = [
    "WHATSAPP",
    "INSTAGRAM",
    "TIKTOK",
    "PHONE",
    "WALK_IN",
    "OTHER",
] as const;
export const DELIVERY_METHODS = ["PICKUP", "DELIVERY"] as const;

export const ORDER_STATUSES = ["PENDING", "COMPLETED", "CANCELLED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const MAX_ORDER_ITEMS = 50;
export const MAX_ITEM_QUANTITY = 100;
/** Totals are stored as 32-bit integers (kobo); ₦20,000,000 is far above any real order. */
export const MAX_ORDER_TOTAL_KOBO = 2_000_000_000;

const kobo = z
    .number()
    .int("Must be a whole number of kobo.")
    .min(0, "Cannot be negative.")
    .max(MAX_PRICE_KOBO, "Amount is too high.");

const orderItemSchema = z.strictObject({
    variantId: z.uuid("Choose an item."),
    quantity: z
        .number()
        .int("Must be a whole number.")
        .min(1, "At least 1.")
        .max(MAX_ITEM_QUANTITY, `At most ${MAX_ITEM_QUANTITY}.`),
});

/** Prices are never sent: the server reads them, so a stale screen cannot set them. */
export const orderCreateSchema = z
    .strictObject({
        customer: customerInputSchema,
        source: z.enum(ORDER_SOURCES, "Choose where the order came from."),
        items: z
            .array(orderItemSchema)
            .min(1, "Add at least one item.")
            .max(MAX_ORDER_ITEMS, `At most ${MAX_ORDER_ITEMS} items.`)
            .refine(
                (items) => new Set(items.map((item) => item.variantId)).size === items.length,
                "Each item can be added once; change its quantity instead.",
            ),
        deliveryMethod: z.enum(DELIVERY_METHODS, "Choose pickup or delivery.").default("PICKUP"),
        deliveryAddress: z.string().trim().max(300, "At most 300 characters.").default(""),
        discountKobo: kobo.default(0),
        deliveryFeeKobo: kobo.default(0),
        note: z.string().trim().max(500, "At most 500 characters.").default(""),
    })
    .refine((o) => o.deliveryMethod === "PICKUP" || o.deliveryAddress !== "", {
        path: ["deliveryAddress"],
        message: "Enter the delivery address.",
    })
    .refine((o) => o.deliveryMethod === "DELIVERY" || o.deliveryAddress === "", {
        path: ["deliveryAddress"],
        message: "Pickup orders have no delivery address.",
    })
    .refine((o) => o.deliveryMethod === "DELIVERY" || o.deliveryFeeKobo === 0, {
        path: ["deliveryFeeKobo"],
        message: "Pickup orders have no delivery fee.",
    });
export type OrderCreate = z.infer<typeof orderCreateSchema>;

const page = z.coerce.number().int().min(1).default(1);
const limit = z.coerce.number().int().min(1).max(100).default(20);

export const orderListQuerySchema = z.object({
    page,
    limit,
    /** Order number, customer name or phone. */
    q: z.string().trim().max(120).default(""),
    status: z.enum(ORDER_STATUSES).optional(),
    source: z.enum(ORDER_SOURCES).optional(),
    paymentStatus: z.enum(["UNPAID", "PARTIALLY_PAID", "PAID"]).optional(),
    /** One customer's orders, for their page. */
    customerId: z.uuid().optional(),
});
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;
