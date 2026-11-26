import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { apiRequest } from "./api-client";
import { ApiError } from "./api-error";

function mockFetch(impl: () => Promise<Response>) {
    const fetchMock = vi.fn(impl);
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

function requestInit(fetchMock: ReturnType<typeof mockFetch>) {
    return fetchMock.mock.calls[0] as unknown as [string, RequestInit];
}

const userSchema = z.object({ user: z.object({ email: z.string() }) });

describe("apiRequest", () => {
    it("sends credentials and a JSON body", async () => {
        const fetchMock = mockFetch(async () => Response.json({}));
        await apiRequest("/auth/login", { method: "POST", json: { a: 1 } });

        const [url, init] = requestInit(fetchMock);
        expect(url).toBe("http://api.test/auth/login");
        expect(init.credentials).toBe("include");
        expect(init.body).toBe('{"a":1}');
        expect(init.headers).toMatchObject({ "Content-Type": "application/json" });
    });

    it("omits Content-Type when there is no body", async () => {
        const fetchMock = mockFetch(async () => Response.json({}));
        await apiRequest("/auth/me");
        expect(requestInit(fetchMock)[1].headers).not.toHaveProperty("Content-Type");
    });

    it("returns nothing when no schema is given", async () => {
        mockFetch(async () => Response.json({ secret: "value" }));
        await expect(apiRequest("/x")).resolves.toBeUndefined();
    });

    it("returns the parsed body and drops fields the schema does not describe", async () => {
        mockFetch(async () =>
            Response.json({ user: { email: "a@b.co", internal: true }, extra: 1 }),
        );
        await expect(apiRequest("/auth/me", { schema: userSchema })).resolves.toEqual({
            user: { email: "a@b.co" },
        });
    });

    it("rejects a drifted response shape with INVALID_RESPONSE and logs only field paths", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mockFetch(async () => Response.json({ user: { emailAddress: "private@b.co" } }));

        await expect(apiRequest("/auth/me", { schema: userSchema })).rejects.toMatchObject({
            status: 200,
            code: "INVALID_RESPONSE",
        });
        expect(consoleError).toHaveBeenCalledWith("Unexpected response shape from /auth/me:", [
            "user.email",
        ]);
        expect(JSON.stringify(consoleError.mock.calls)).not.toContain("private@b.co");
    });

    it("rejects a 200 HTML page (e.g. a misrouted proxy) when a schema is expected", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        mockFetch(async () => new Response("<html></html>", { status: 200 }));
        await expect(apiRequest("/auth/me", { schema: userSchema })).rejects.toMatchObject({
            code: "INVALID_RESPONSE",
        });
    });

    it("throws ApiError with status and message for the current error shape", async () => {
        mockFetch(async () =>
            Response.json({ error: "Invalid email or password." }, { status: 401 }),
        );
        const error = await apiRequest("/auth/login").catch((e: unknown) => e);
        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({
            status: 401,
            code: "HTTP_ERROR",
            message: "Invalid email or password.",
        });
    });

    it("reads code from the ADR-007 error shape", async () => {
        mockFetch(async () =>
            Response.json(
                { error: { code: "RATE_LIMITED", message: "Slow down" } },
                { status: 429 },
            ),
        );
        await expect(apiRequest("/x")).rejects.toMatchObject({ status: 429, code: "RATE_LIMITED" });
    });

    it("handles a non-JSON error body", async () => {
        mockFetch(async () => new Response("<html>Bad gateway</html>", { status: 502 }));
        await expect(apiRequest("/x")).rejects.toMatchObject({ status: 502, code: "HTTP_ERROR" });
    });

    it("maps a failed fetch to NETWORK_ERROR", async () => {
        mockFetch(async () => {
            throw new TypeError("Failed to fetch");
        });
        await expect(apiRequest("/x")).rejects.toMatchObject({ status: 0, code: "NETWORK_ERROR" });
    });

    it("maps a timeout to TIMEOUT", async () => {
        mockFetch(async () => {
            throw new DOMException("timed out", "TimeoutError");
        });
        await expect(apiRequest("/x")).rejects.toMatchObject({ status: 0, code: "TIMEOUT" });
    });

    it("rethrows caller cancellation untouched", async () => {
        mockFetch(async () => {
            throw new DOMException("aborted", "AbortError");
        });
        await expect(apiRequest("/x")).rejects.toMatchObject({ name: "AbortError" });
    });
});
