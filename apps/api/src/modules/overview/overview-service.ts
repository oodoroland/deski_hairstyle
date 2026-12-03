import { prisma } from "../../lib/prisma.js";
import { shopDayStart, shopMonthStart } from "../../lib/shop-time.js";
import { listStock } from "../inventory/inventory-service.js";
import { orderRowSelect, toOrderRow } from "../orders/order-shapes.js";

const RECENT_ORDERS = 5;
const LOW_STOCK_SHOWN = 5;

type Totals = {
    todayCount: number;
    todayKobo: bigint;
    monthCount: number;
    monthKobo: bigint;
    owedCount: number;
    owedKobo: bigint;
    pendingOrders: number;
};

/**
 * The owner's first screen. Sales are orders recorded (not cancelled) in Lagos
 * time; money owed is what non-cancelled orders still have to pay.
 */
export async function getOverview(now = new Date()) {
    const dayStart = shopDayStart(now);
    const monthStart = shopMonthStart(now);
    // Sums are bigint: a month of sales can pass the 32-bit limit.
    const [[totals], [transfers], recentRows, lowStock] = await Promise.all([
        prisma.$queryRaw<Totals[]>`
            SELECT
                COUNT(*) FILTER (WHERE "createdAt" >= ${dayStart})::int AS "todayCount",
                COALESCE(SUM("totalKobo") FILTER (WHERE "createdAt" >= ${dayStart}), 0)::bigint AS "todayKobo",
                COUNT(*) FILTER (WHERE "createdAt" >= ${monthStart})::int AS "monthCount",
                COALESCE(SUM("totalKobo") FILTER (WHERE "createdAt" >= ${monthStart}), 0)::bigint AS "monthKobo",
                COUNT(*) FILTER (WHERE "paymentStatus" <> 'PAID')::int AS "owedCount",
                COALESCE(SUM("totalKobo" - "paidKobo"), 0)::bigint AS "owedKobo",
                COUNT(*) FILTER (WHERE "status" = 'PENDING')::int AS "pendingOrders"
            FROM "Order" WHERE "status" <> 'CANCELLED'`,
        prisma.$queryRaw<{ count: number; amountKobo: bigint }[]>`
            SELECT COUNT(*)::int AS "count", COALESCE(SUM("amountKobo"), 0)::bigint AS "amountKobo"
            FROM "Payment" WHERE "status" = 'PENDING'`,
        prisma.order.findMany({
            select: orderRowSelect,
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: RECENT_ORDERS,
        }),
        listStock({ page: 1, limit: LOW_STOCK_SHOWN, q: "", low: true }),
    ]);

    return {
        today: { orderCount: totals!.todayCount, salesKobo: Number(totals!.todayKobo) },
        month: { orderCount: totals!.monthCount, salesKobo: Number(totals!.monthKobo) },
        owed: { orderCount: totals!.owedCount, amountKobo: Number(totals!.owedKobo) },
        pendingTransfers: { count: transfers!.count, amountKobo: Number(transfers!.amountKobo) },
        pendingOrders: totals!.pendingOrders,
        recentOrders: recentRows.map(toOrderRow),
        lowStock: {
            items: lowStock.items,
            total: lowStock.total,
            threshold: lowStock.lowStockThreshold,
        },
    };
}
