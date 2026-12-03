"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "./query-client";

/** Dashboard data cache. Mounted once in the dashboard layout. */
export function QueryProvider({ children }: { children: ReactNode }) {
    const router = useRouter();
    const [queryClient] = useState(() =>
        createQueryClient(() => {
            // Read at redirect time: path and query (e.g. list filters) as they are now.
            // The login page only follows same-site paths (getSafeRedirect).
            const here = `${window.location.pathname}${window.location.search}`;
            router.replace(`/login?next=${encodeURIComponent(here)}`);
        }),
    );

    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
