import { afterAll, beforeEach } from "vitest";
import { prisma } from "../lib/prisma.js";

beforeEach(async () => {
    await prisma.$executeRawUnsafe(
        'TRUNCATE "ReviewInvite", "ReviewMedia", "Review", "ProductMedia", "Payment", "InventoryMovement", "OrderItem", "Order", "Customer", "ProductVariant", "Product", "Category", "Session", "User", "Store" RESTART IDENTITY CASCADE',
    );
    // Not owned by a table, so TRUNCATE leaves it; tests expect DH-0001 first.
    await prisma.$executeRawUnsafe('ALTER SEQUENCE "Order_number_seq" RESTART');
});

afterAll(async () => {
    await prisma.$disconnect();
});
