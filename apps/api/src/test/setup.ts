import { afterAll, beforeEach } from "vitest";
import { prisma } from "../lib/prisma.js";

beforeEach(async () => {
    await prisma.$executeRawUnsafe(
        'TRUNCATE "InventoryMovement", "ProductVariant", "Product", "Category", "Session", "User", "Store" RESTART IDENTITY CASCADE',
    );
});

afterAll(async () => {
    await prisma.$disconnect();
});
