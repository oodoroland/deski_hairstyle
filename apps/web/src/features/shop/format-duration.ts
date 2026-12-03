/** A video's length as m:ss, or null when unknown. */
export function formatDuration(seconds: number | null): string | null {
    if (!seconds || !Number.isFinite(seconds)) return null;
    const whole = Math.round(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
