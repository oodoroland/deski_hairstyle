import { prisma } from "../../lib/prisma.js";
import type { OwnerClient } from "../../test/helpers.js";

/** Test data for the public shop, made through the owner API like the real thing. */

type StyleInput = {
    name: string;
    prices?: number[];
    /** Old prices, by the same position as `prices`. */
    compareAt?: (number | null)[];
    categoryId?: string | null;
    status?: "DRAFT" | "PUBLISHED";
    publishAt?: string | null;
    media?: ("IMAGE" | "VIDEO")[];
    looks?: ("EVERYDAY" | "OCCASION" | "GLUELESS")[];
};

export async function createStyle(owner: OwnerClient, input: StyleInput) {
    const prices = input.prices ?? [6_500_000];
    const res = await owner
        .post("/admin/products", {
            name: input.name,
            categoryId: input.categoryId ?? null,
            status: input.status ?? "PUBLISHED",
            publishAt: input.publishAt ?? null,
            looks: input.looks ?? [],
            variants: prices.map((priceKobo, index) => ({
                options: [{ name: "Length", value: `${16 + index * 2}"` }],
                priceKobo,
                compareAtPriceKobo: input.compareAt?.[index] ?? null,
            })),
        })
        .expect(201);
    const product = res.body.product as {
        id: string;
        slug: string;
        variants: { id: string }[];
    };
    for (const [position, kind] of (input.media ?? ["IMAGE"]).entries()) {
        await addMedia(product.id, kind, "READY", position);
    }
    return product;
}

export function addMedia(
    productId: string,
    kind: "IMAGE" | "VIDEO",
    status: "READY" | "PROCESSING",
    position: number,
) {
    return prisma.productMedia.create({
        data: {
            productId,
            kind,
            status,
            position,
            label: kind === "VIDEO" ? "The hairline" : "",
            publicId: `deski/products/${productId}-${position}`,
            width: 1080,
            height: 1920,
            bytes: 1000,
            durationSec: kind === "VIDEO" ? 18 : null,
        },
    });
}

export function setStock(variantId: string, onHand: number, reserved = 0) {
    return prisma.productVariant.update({ where: { id: variantId }, data: { onHand, reserved } });
}

export async function createCategory(owner: OwnerClient, name: string): Promise<string> {
    const res = await owner.post("/admin/categories", { name }).expect(201);
    return res.body.category.id;
}
