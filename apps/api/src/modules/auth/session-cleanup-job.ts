import { logger } from "../../lib/logger.js";
import { deleteExpiredSessions } from "./session-service.js";

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Hourly purge of expired sessions (ADR-011). Expired sessions are already
 * rejected on use; this only keeps the table small. Correct for one API
 * instance; wrap in pg_try_advisory_lock before scaling out.
 * Returns a stop function for graceful shutdown.
 */
export function startSessionCleanup(): () => void {
    const run = async () => {
        try {
            const deleted = await deleteExpiredSessions();
            if (deleted > 0) logger.info({ deleted }, "expired sessions removed");
        } catch (error) {
            logger.error({ err: error }, "session cleanup failed");
        }
    };

    void run();
    const timer = setInterval(run, CLEANUP_INTERVAL_MS);
    timer.unref();
    return () => clearInterval(timer);
}
