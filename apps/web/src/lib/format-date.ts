/** 12-hour clock everywhere: "1 Dec 2026, 4:02 pm". */
const DATE_TIME = new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
});

/** "27 Nov 2026, 3:05 pm" in the viewer's time zone. */
export function formatDateTime(iso: string): string {
    return DATE_TIME.format(new Date(iso));
}

const DATE = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" });

/** "27 Nov 2026" in the viewer's time zone. */
export function formatDate(iso: string): string {
    return DATE.format(new Date(iso));
}
