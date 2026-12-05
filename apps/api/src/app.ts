import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { env } from "./lib/env.js";
import { prisma } from "./lib/prisma.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { refreshShopAfterChange } from "./middleware/refresh-shop.js";
import { requestLogger } from "./middleware/request-logger.js";
import { verifyOrigin } from "./middleware/verify-origin.js";
import { createAdminRouter } from "./modules/admin/admin-router.js";
import { createAuthRouter } from "./modules/auth/auth-routes.js";
import { createWebhookRouter } from "./modules/media/webhook-routes.js";
import { createReviewLinkRouter } from "./modules/reviews/review-link-routes.js";
import { createStorefrontRouter } from "./modules/storefront/storefront-routes.js";
import { createHealthRouter, type DatabaseCheck } from "./modules/health/health-routes.js";

type AppOptions = { checkDatabase?: DatabaseCheck };

const defaultDatabaseCheck: DatabaseCheck = async () => {
    await prisma.$queryRaw`SELECT 1`;
};

/** Builds the Express app without listening, so tests can drive it directly. */
export function createApp({ checkDatabase = defaultDatabaseCheck }: AppOptions = {}): Express {
    const app = express();

    app.set("trust proxy", env.TRUST_PROXY);
    app.disable("x-powered-by");

    app.use(requestLogger);
    app.use(helmet());
    app.use("/health", createHealthRouter(checkDatabase));

    // Webhooks come from servers, not browsers: before the origin check and JSON
    // parser, each verifying its own signature over the raw body.
    app.use("/webhooks", createWebhookRouter());

    app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
    app.use(verifyOrigin(env.WEB_ORIGIN));

    // The public shop's answers are cached and shared by every visitor, so they
    // must never depend on who asks: mounted before the cookie parser, its routes
    // cannot read a session (requireOwner there would always answer 401).
    app.use("/public", createStorefrontRouter());
    app.use("/review-links", createReviewLinkRouter());

    app.use(cookieParser());
    app.use(express.json({ limit: "100kb" }));

    app.use("/auth", createAuthRouter());
    app.use("/admin", refreshShopAfterChange, createAdminRouter());

    app.use(notFoundHandler);
    app.use(errorHandler);
    return app;
}
