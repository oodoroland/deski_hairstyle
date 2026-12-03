import { ApiError } from "@/lib/api-error";

/**
 * Maps a failed sign-in to user-facing copy. The server's message is never
 * shown verbatim so wording stays consistent and nothing internal leaks.
 */
export function getLoginErrorMessage(error: unknown): string {
    if (!(error instanceof ApiError)) {
        return "Something went wrong. Please try again.";
    }

    switch (error.status) {
        case 0:
            return error.code === "TIMEOUT"
                ? "The server took too long to respond. Please try again."
                : "We couldn't reach the server. Check your connection and try again.";
        case 400:
            return "Check your email and password and try again.";
        case 401:
            return "Invalid email or password.";
        case 403:
            return "This sign-in request was blocked. Reload the page and try again.";
        case 429:
            return "Too many sign-in attempts. Please wait a few minutes and try again.";
        default:
            return "Something went wrong on our side. Please try again.";
    }
}
