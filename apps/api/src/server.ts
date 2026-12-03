import { createApp } from "./app.js";
import { env } from "./lib/env.js";
import { logger } from "./lib/logger.js";
import { prisma } from "./lib/prisma.js";
import { startSessionCleanup } from "./modules/auth/session-cleanup-job.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function start() {
    await prisma.$connect();

    const server = createApp().listen(env.PORT, () => {
        logger.info({ port: env.PORT, nodeEnv: env.NODE_ENV }, "API listening");
    });
    const stopSessionCleanup = startSessionCleanup();

    let shuttingDown = false;
    const shutdown = (signal: string) => {
        if (shuttingDown) return;
        shuttingDown = true;
        logger.info({ signal }, "shutting down");

        // Keep-alive sockets can hold server.close() open forever (ADR-010).
        setTimeout(() => {
            logger.error("shutdown timed out, forcing exit");
            process.exit(1);
        }, SHUTDOWN_TIMEOUT_MS).unref();

        stopSessionCleanup();
        server.close(async () => {
            await prisma.$disconnect();
            logger.info("shutdown complete");
            process.exit(0);
        });
        server.closeIdleConnections();
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
}

process.on("unhandledRejection", (reason) => {
    logger.fatal({ err: reason }, "unhandled promise rejection");
    process.exit(1);
});
process.on("uncaughtException", (error) => {
    logger.fatal({ err: error }, "uncaught exception");
    process.exit(1);
});

start().catch(async (error: unknown) => {
    logger.fatal({ err: error }, "failed to start API");
    await prisma.$disconnect().catch(() => {});
    process.exit(1);
});
