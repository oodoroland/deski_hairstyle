import { Router } from "express";

export type DatabaseCheck = () => Promise<void>;

const READY_TIMEOUT_MS = 2_000;

function withTimeout(check: DatabaseCheck): Promise<void> {
    return Promise.race([
        check(),
        new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("timeout")), READY_TIMEOUT_MS).unref(),
        ),
    ]);
}

/**
 * ADR-010. `live`: the process is up (restart if not).
 * `ready`: the database answers (stop routing traffic if not).
 */
export function createHealthRouter(checkDatabase: DatabaseCheck): Router {
    const router = Router();

    router.get("/live", (_req, res) => {
        res.status(200).json({ status: "ok" });
    });

    router.get("/ready", async (req, res) => {
        try {
            await withTimeout(checkDatabase);
            res.status(200).json({ status: "ok" });
        } catch (error) {
            req.log.warn({ err: error }, "readiness check failed");
            res.status(503).json({ status: "unavailable" });
        }
    });

    return router;
}
