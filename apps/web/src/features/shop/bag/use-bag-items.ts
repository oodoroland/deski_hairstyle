"use client";

import { useEffect, useState } from "react";
import { env } from "@/lib/env";
import { bagResponseSchema, type BagItemDetails } from "../shop-schemas";
import type { BagLine } from "./bag-store";

type BagItems =
    | { status: "loading" }
    | { status: "error" }
    | { status: "ready"; byId: Map<string, BagItemDetails> };

/**
 * Fresh names, prices and stock for the bag's versions, fetched while the bag
 * is open. Only a change in which versions are in the bag fetches again.
 */
export function useBagItems(lines: BagLine[], enabled: boolean): BagItems {
    const key = lines
        .map((line) => line.variantId)
        .sort()
        .join(",");
    const [state, setState] = useState<{ key: string; items: BagItems } | null>(null);

    useEffect(() => {
        if (!enabled || !key) return;
        const controller = new AbortController();
        fetch(`${env.NEXT_PUBLIC_API_URL}/public/bag?ids=${key}`, {
            headers: { Accept: "application/json" },
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]),
        })
            .then(async (response) => {
                if (!response.ok) throw new Error(`Bag answered ${response.status}.`);
                const { items } = bagResponseSchema.parse(await response.json());
                setState({
                    key,
                    items: { status: "ready", byId: new Map(items.map((i) => [i.id, i])) },
                });
            })
            .catch(() => {
                if (!controller.signal.aborted) setState({ key, items: { status: "error" } });
            });
        return () => controller.abort();
    }, [enabled, key]);

    if (!key) return { status: "ready", byId: new Map() };
    return state?.key === key ? state.items : { status: "loading" };
}
