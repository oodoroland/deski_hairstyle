import type { OwnerClient } from "./helpers.js";

/** A product with one variant per `stock` entry (Length 1, 2, …), each with that many units. */
export async function productWithStock(
    owner: OwnerClient,
    name: string,
    stock: number[],
    priceKobo = 10_000,
) {
    const res = await owner
        .post("/admin/products", {
            name,
            variants: stock.map((openingStock, index) => ({
                options: stock.length > 1 ? [{ name: "Length", value: String(index + 1) }] : [],
                priceKobo,
                openingStock,
            })),
        })
        .expect(201);
    return res.body.product as { id: string; variants: { id: string }[] };
}

export const customer = { name: "Ada Obi", phone: "0803 123 4567" };

export function placeOrder(
    owner: OwnerClient,
    items: { variantId: string; quantity: number }[],
    extra = {},
) {
    return owner.post("/admin/orders", { customer, source: "WHATSAPP", items, ...extra });
}
