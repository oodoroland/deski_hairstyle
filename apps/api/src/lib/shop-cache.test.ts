import { afterEach, describe, expect, it, vi } from "vitest";
import { sendRefresh } from "./shop-cache.js";

const target = { url: "http://web.test/api/revalidate", secret: "s".repeat(32) };

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("sendRefresh", () => {
    it("asks the web shop to clear its cache, with the shared secret", async () => {
        const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(null));
        vi.stubGlobal("fetch", fetchMock);
        await sendRefresh(target);
        const [url, init] = fetchMock.mock.calls[0]!;
        expect(url).toBe(target.url);
        expect(init?.method).toBe("POST");
        expect(new Headers(init?.headers).get("Authorization")).toBe(`Bearer ${target.secret}`);
    });

    it("never throws when the web is down or refuses", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => Promise.reject(new Error("ECONNREFUSED"))),
        );
        await expect(sendRefresh(target)).resolves.toBeUndefined();
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => new Response(null, { status: 401 })),
        );
        await expect(sendRefresh(target)).resolves.toBeUndefined();
    });
});
