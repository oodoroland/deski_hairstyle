import "express";

declare module "express-serve-static-core" {
    interface Locals {
        /** Set by `requireAuth`; present on every route mounted behind it. */
        auth?: { userId: string; sessionId: string };
    }
}
