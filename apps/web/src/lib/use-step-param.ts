"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * The current form step lives in the URL (?step=media), so a refresh keeps
 * your place. Unknown values fall back to the first step.
 */
export function useStepParam<Id extends string>(ids: readonly Id[]) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const raw = searchParams.get("step");
    const current = (ids as readonly string[]).includes(raw ?? "") ? (raw as Id) : ids[0]!;

    const setStep = useCallback(
        (id: Id) => {
            const params = new URLSearchParams(searchParams.toString());
            if (id === ids[0]) params.delete("step");
            else params.set("step", id);
            const query = params.toString();
            router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
        },
        [ids, pathname, router, searchParams],
    );

    return [current, setStep] as const;
}
