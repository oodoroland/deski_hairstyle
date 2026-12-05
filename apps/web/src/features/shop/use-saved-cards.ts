"use client";

import { useEffect, useState } from "react";
import type { SavedStyle } from "./saved-store";
import type { StyleCard } from "./shop-schemas";
import { fetchSavedStyles } from "./showroom-api";

export type SavedCards =
    | { status: "loading" }
    | { status: "error" }
    | { status: "ready"; bySlug: Map<string, StyleCard> };

/**
 * Today's price and stock for the saved styles, fetched while the list is
 * open. A style missing from a ready answer was hidden or deleted. Only a
 * change in which styles are saved fetches again.
 */
export function useSavedCards(saved: SavedStyle[], enabled: boolean): SavedCards {
    const key = saved
        .map((style) => style.slug)
        .sort()
        .join(",");
    const [state, setState] = useState<{ key: string; cards: SavedCards } | null>(null);

    useEffect(() => {
        if (!enabled || !key) return;
        const controller = new AbortController();
        fetchSavedStyles(key.split(","), controller.signal)
            .then((cards) => {
                setState({
                    key,
                    cards: { status: "ready", bySlug: new Map(cards.map((c) => [c.slug, c])) },
                });
            })
            .catch(() => {
                if (!controller.signal.aborted) setState({ key, cards: { status: "error" } });
            });
        return () => controller.abort();
    }, [enabled, key]);

    if (!key) return { status: "ready", bySlug: new Map() };
    return state?.key === key ? state.cards : { status: "loading" };
}
