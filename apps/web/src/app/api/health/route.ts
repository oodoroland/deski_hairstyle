/** For the container's health check: the server answers. Does not call the API. */
export function GET() {
    return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
