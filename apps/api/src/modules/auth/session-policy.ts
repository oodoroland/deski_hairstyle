const HOUR_MS = 60 * 60 * 1000;

/** "Remember me" sessions: 7-day absolute expiry (ADR-005). */
export const REMEMBERED_SESSION_MS = 7 * 24 * HOUR_MS;

/** Default sessions: one working day, and the cookie dies with the browser. */
export const STANDARD_SESSION_MS = 12 * HOUR_MS;

export type SessionPolicy = {
    expiresAt: Date;
    /** Whether the browser cookie should outlive the browser session. */
    persistent: boolean;
};

export function resolveSessionPolicy(rememberMe: boolean, now: Date = new Date()): SessionPolicy {
    const durationMs = rememberMe ? REMEMBERED_SESSION_MS : STANDARD_SESSION_MS;

    return {
        expiresAt: new Date(now.getTime() + durationMs),
        persistent: rememberMe,
    };
}
