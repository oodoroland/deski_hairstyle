import type { Prisma } from "../../generated/prisma/client.js";
import { errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { MAX_ORDER_TOTAL_KOBO, type OrderCreate } from "./order-schemas.js";
import { nextOrderNumber } from "./order-number.js";
import { orderDetailSelect, toOrderDetail, variantLabel } from "./order-shapes.js";

type Item = OrderCreate["items"][number];
type VariantForSale = {
    id: string;
    sku: string;
    options: unknown;
    priceKobo: number;
    isActive: boolean;
    product: { name: string };
};

/**
 * Holds `quantity` units for a pending order: one conditional UPDATE, so two
 * orders for the last unit cannot both succeed (ADR-018). Throws 409 with what
 * is still available when there is not enough.
 */
async function holdStock(tx: Prisma.TransactionClient, item: Item, variant: VariantForSale) {
    const held = await tx.$executeRaw`
        UPDATE "ProductVariant"
        SET "reserved" = "reserved" + ${item.quantity}
        WHERE "id" = ${item.variantId}::uuid AND "onHand" - "reserved" >= ${item.quantity}`;
    if (held === 1) return;

    const [stock] = await tx.$queryRaw<{ available: number }[]>`
        SELECT "onHand" - "reserved" AS available FROM "ProductVariant"
        WHERE "id" = ${item.variantId}::uuid`;
    const label = `${variant.product.name} (${variantLabel(variant.options as [])})`;
    throw errors.conflict(`Not enough stock for ${label}: ${stock?.available ?? 0} available.`);
}

/**
 * Records an order and holds its stock, all or nothing:
 * - the customer is found by phone (or created), and their name, email and
 *   delivery address follow what was entered this time;
 * - prices come from the database, never the request;
 * - names, labels, SKUs and prices are copied onto the order, so later product
 *   changes never alter it.
 */
export async function createOrder(input: OrderCreate) {
 
    const row = await prisma.$transaction(async (tx) => {
        const variants = await tx.productVariant.findMany({
            where: { id: { in: input.items.map((item) => item.variantId) } },
            select: {
                id: true,
                sku: true,
                options: true,
                priceKobo: true,
                isActive: true,
                product: { select: { name: true } },
            },
        });
        const byId = new Map(variants.map((variant) => [variant.id, variant]));

        input.items.forEach((item, index) => {
            const variant = byId.get(item.variantId);
            if (!variant) {
                throw errors.validation({
                    [`items.${index}.variantId`]: "This item no longer exists.",
                });
            }
            if (!variant.isActive) {
                throw errors.conflict(
                    `${variant.product.name} (${variantLabel(variant.options as [])}) is not on sale.`,
                );
            }
        });

        // Same row order for every order, so two orders never wait on each other (no deadlock).
        const lockOrder = [...input.items].sort((a, b) => a.variantId.localeCompare(b.variantId));
        for (const item of lockOrder) await holdStock(tx, item, byId.get(item.variantId)!);

        const subtotalKobo = input.items.reduce(
            (sum, item) => sum + byId.get(item.variantId)!.priceKobo * item.quantity,
            0,
        );
        if (input.discountKobo > subtotalKobo) {
            throw errors.validation({
                discountKobo: "The discount cannot be more than the items.",
            });
        }
        const totalKobo = subtotalKobo - input.discountKobo + input.deliveryFeeKobo;
        if (totalKobo > MAX_ORDER_TOTAL_KOBO) {
            throw errors.validation({ items: "This order is too large to record in one go." });
        }

        const { name, phone, email } = input.customer;
        // A delivery address is remembered for this customer's next order.
        const address =
            input.deliveryMethod === "DELIVERY" ? { address: input.deliveryAddress } : {};
        const customer = await tx.customer.upsert({
            where: { phone },
            create: { name, phone, email, ...address },
            update: { name, ...(email ? { email } : {}), ...address },
            select: { id: true },
        });

        const created = await tx.order.create({
            data: {
                number: await nextOrderNumber(tx),
                source: input.source,
                customerId: customer.id,
                customerName: name,
                customerPhone: phone,
                customerEmail: email,
                subtotalKobo,
                discountKobo: input.discountKobo,
                deliveryFeeKobo: input.deliveryFeeKobo,
                deliveryMethod: input.deliveryMethod,
                deliveryAddress: input.deliveryAddress,
                totalKobo,
                note: input.note,
                items: {
                    create: input.items.map((item) => {
                        const variant = byId.get(item.variantId)!;
                        return {
                            variantId: variant.id,
                            productName: variant.product.name,
                            variantLabel: variantLabel(variant.options as []),
                            sku: variant.sku,
                            unitPriceKobo: variant.priceKobo,
                            quantity: item.quantity,
                        };
                    }),
                },
            },
            select: { id: true },
        });
        return tx.order.findUniqueOrThrow({ where: { id: created.id }, select: orderDetailSelect });
    });
    return toOrderDetail(row);
}

export async function getOrder(id: string) {
    const row = await prisma.order.findUnique({ where: { id }, select: orderDetailSelect });
    if (!row) throw errors.notFound();
    return toOrderDetail(row);
}
