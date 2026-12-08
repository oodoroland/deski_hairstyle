import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({ revalidateTag }));

const SECRET = "s".repeat(32);

async function loadRoute(secret: string | undefined) {
    vi.resetModules();
    vi.stubEnv("REVALIDATE_SECRET", secret ?? "");
    return import("./route");
}

const call = (route: Awaited<ReturnType<typeof loadRoute>>, authorization?: string) =>
    route.POST(
        new Request("http://web.test/api/revalidate", {
            method: "POST",
            headers: authorization ? { authorization } : {},
        }),
    );

beforeEach(() => {
    revalidateTag.mockClear();
});

describe("POST /api/revalidate", () => {
    it("drops the shop's cached data for the API", async () => {
        const route = await loadRoute(SECRET);
        const response = await call(route, `Bearer ${SECRET}`);
        expect(response.status).toBe(200);
        expect(revalidateTag).toHaveBeenCalledWith("shop", { expire: 0 });
    });

    it("refuses anyone without the secret", async () => {
        const route = await loadRoute(SECRET);
        expect((await call(route)).status).toBe(401);
        expect((await call(route, "Bearer wrong")).status).toBe(401);
        expect(revalidateTag).not.toHaveBeenCalled();
    });

    it("is switched off when no secret is set", async () => {
        const route = await loadRoute(undefined);
        expect((await call(route, `Bearer ${SECRET}`)).status).toBe(404);
        expect(revalidateTag).not.toHaveBeenCalled();
    });
});
