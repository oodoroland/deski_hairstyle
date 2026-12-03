import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import type { OrderListQuery } from "./order-schemas.js";
import { orderRowSelect, toOrderRow } from "./order-shapes.js";

/** Newest first; search matches the order number, customer name or phone. */
export async function listOrders({
    page,
    limit,
    q,
    status,
    source,
    paymentStatus,
    customerId,
}: OrderListQuery) {
    const digits = q.replace(/\D/g, "");
    const where: Prisma.OrderWhereInput = {
        ...(status ? { status } : {}),
        ...(source ? { source } : {}),
        ...(paymentStatus ? { paymentStatus } : {}),
        ...(customerId ? { customerId } : {}),
        ...(q
            ? {
                  OR: [
                      { number: { contains: q, mode: "insensitive" } },
                      { customerName: { contains: q, mode: "insensitive" } },
                      // "0803 123" finds +234803123…: compare digits, ignoring the leading 0.
                      ...(digits.length >= 4
                          ? [{ customerPhone: { contains: digits.replace(/^0/, "") } }]
                          : []),
                  ],
              }
            : {}),
    };
    const [total, rows] = await prisma.$transaction([
        prisma.order.count({ where }),
        prisma.order.findMany({
            where,
            select: orderRowSelect,
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            skip: (page - 1) * limit,
            take: limit,
        }),
    ]);
    return { items: rows.map(toOrderRow), page, limit, total };
}
