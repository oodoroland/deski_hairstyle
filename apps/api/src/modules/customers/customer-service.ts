import { Prisma } from "../../generated/prisma/client.js";
import { errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { isRecordNotFound, isUniqueViolation } from "../../lib/prisma-errors.js";
import {
    REPEAT_MIN_ORDERS,
    VIP_MIN_SPENT_KOBO,
    type CustomerListQuery,
    type CustomerSort,
    type CustomerUpdate,
} from "./customer-schemas.js";

type CustomerRow = {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    address: string;
    createdAt: Date;
    orderCount: bigint;
    cancelledCount: bigint;
    totalSpentKobo: bigint;
    lastOrderAt: Date | null;
};

/**
 * One customer with what their orders add up to. Cancelled orders are not
 * orders taken: they are counted apart, and only completed orders count as spent.
 */
const CUSTOMER_STATS = Prisma.sql`
    SELECT c."id", c."name", c."phone", c."email", c."address", c."createdAt",
        COUNT(o."id") FILTER (WHERE o."status" <> 'CANCELLED') AS "orderCount",
        COUNT(o."id") FILTER (WHERE o."status" = 'CANCELLED') AS "cancelledCount",
        COALESCE(SUM(o."totalKobo") FILTER (WHERE o."status" = 'COMPLETED'), 0)::bigint
            AS "totalSpentKobo",
        MAX(o."createdAt") FILTER (WHERE o."status" <> 'CANCELLED') AS "lastOrderAt"
    FROM "Customer" c
    LEFT JOIN "Order" o ON o."customerId" = c."id"`;

/** Fixed SQL per sort key, so nothing from the request reaches ORDER BY. */
const ORDER_BY: Record<CustomerSort, Prisma.Sql> = {
    name: Prisma.sql`c."name"`,
    orders: Prisma.sql`"orderCount"`,
    spent: Prisma.sql`"totalSpentKobo"`,
    lastOrder: Prisma.sql`"lastOrderAt"`,
};

function toCustomer(row: CustomerRow) {
    const orderCount = Number(row.orderCount);
    const totalSpentKobo = Number(row.totalSpentKobo);
    return {
        ...row,
        orderCount,
        cancelledCount: Number(row.cancelledCount),
        totalSpentKobo,
        isVip: totalSpentKobo >= VIP_MIN_SPENT_KOBO,
        isRepeat: orderCount >= REPEAT_MIN_ORDERS,
    };
}

/** Search matches the name, or the phone by its digits ("0803 123" finds +234803123…). */
function searchClause(q: string): Prisma.Sql {
    if (!q) return Prisma.empty;
    const digits = q.replace(/\D/g, "").replace(/^0/, "");
    const byPhone =
        digits.length >= 4 ? Prisma.sql` OR c."phone" LIKE ${`%${digits}%`}` : Prisma.empty;
    return Prisma.sql`WHERE (c."name" ILIKE ${`%${q}%`}${byPhone})`;
}

export async function listCustomers({ page, limit, q, sort, dir }: CustomerListQuery) {
    const where = searchClause(q);
    const direction = dir === "asc" ? Prisma.sql`ASC` : Prisma.sql`DESC`;
    const [rows, [count]] = await Promise.all([
        prisma.$queryRaw<CustomerRow[]>`
            ${CUSTOMER_STATS} ${where}
            GROUP BY c."id"
            ORDER BY ${ORDER_BY[sort]} ${direction} NULLS LAST, c."name" ASC, c."id" ASC
            LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
        prisma.$queryRaw<{ total: bigint }[]>`
            SELECT COUNT(*) AS total FROM "Customer" c ${where}`,
    ]);
    return { items: rows.map(toCustomer), page, limit, total: Number(count?.total ?? 0) };
}

export async function getCustomer(id: string) {
    const [row] = await prisma.$queryRaw<CustomerRow[]>`
        ${CUSTOMER_STATS} WHERE c."id" = ${id}::uuid GROUP BY c."id"`;
    if (!row) throw errors.notFound();
    return toCustomer(row);
}

/** Orders keep the details they were placed with; only the customer record changes. */
export async function updateCustomer(id: string, input: CustomerUpdate) {
    await prisma.customer.update({ where: { id }, data: input }).catch((error: unknown) => {
        if (isRecordNotFound(error)) throw errors.notFound();
        if (isUniqueViolation(error, "phone")) {
            throw errors.validation({ phone: "Another customer already has this phone number." });
        }
        throw error;
    });
    return getCustomer(id);
}
