import { apiRequest } from "@/lib/api-client";
import { currentUserResponseSchema, type LoginCredentials } from "./auth-schemas";

/** The response body is not read: success is the session cookie. */
export function login(credentials: LoginCredentials) {
    return apiRequest("/auth/login", { method: "POST", json: credentials });
}

export function logout() {
    return apiRequest("/auth/logout", { method: "POST" });
}

export function getCurrentUser(signal?: AbortSignal) {
    return apiRequest("/auth/me", {
        schema: currentUserResponseSchema,
        ...(signal ? { signal } : {}),
    });
}
