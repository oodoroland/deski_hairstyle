"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { fetchStyle, fetchStyles } from "./showroom-api";
import type { Style, StyleCard } from "./shop-schemas";
import { filterQuery, parseFilter, styleHref, type StyleFilter } from "./style-filter";

export type ShowroomStart = { filter: StyleFilter; styles: StyleCard[]; style: Style | null };

export type ShowroomList =
    { status: "ready"; styles: StyleCard[] } | { status: "loading" } | { status: "error" };

function slugFromPath(pathname: string): string | null {
    const match = /^\/styles\/([^/]+)$/.exec(pathname);
    return match ? decodeURIComponent(match[1]!) : null;
}

const without = (set: Set<string>, value: string) => {
    const next = new Set(set);
    next.delete(value);
    return next;
};

/**
 * The style page's state. The address is the source of truth: the path names
 * the style shown, the query the list it was opened from (swipes move through
 * that list). Choosing a style changes the address in place (no page load),
 * so reload and sharing land on it. Styles and lists fetched are kept for the visit.
 */
/**
 * Fetches the style's first photo (or video poster) into the browser cache,
 * so moving to a prefetched style shows it at once.
 */
function warmStageImage(style: Style) {
    const first = style.media[0];
    const url = first?.kind === "VIDEO" ? first.posterUrl : first?.url;
    if (url) new Image().src = url;
}

export function useShowroom(start: ShowroomStart) {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const filter = parseFilter(searchParams);
    const filterKey = filterQuery(filter);

    const [lists, setLists] = useState(() => new Map([[filterQuery(start.filter), start.styles]]));
    const [listErrors, setListErrors] = useState(new Set<string>());
    const listRequests = useRef(
        new Map([[filterQuery(start.filter), Promise.resolve(start.styles)]]),
    );

    const [details, setDetails] = useState(
        () => new Map(start.style ? [[start.style.slug, start.style]] : []),
    );
    const [failed, setFailed] = useState(new Set<string>());
    const styleRequests = useRef(new Set(start.style ? [start.style.slug] : []));

    // The setters are stable; they are listed for the React Compiler.
    const loadList = useCallback(
        (next: StyleFilter) => {
            const key = filterQuery(next);
            let request = listRequests.current.get(key);
            if (!request) {
                request = fetchStyles(next, AbortSignal.timeout(15_000));
                listRequests.current.set(key, request);
                request.then(
                    (styles) => setLists((current) => new Map(current).set(key, styles)),
                    () => {
                        listRequests.current.delete(key);
                        setListErrors((current) => new Set(current).add(key));
                    },
                );
            }
            return request;
        },
        [setLists, setListErrors],
    );

    const loadStyle = useCallback(
        (slug: string) => {
            if (styleRequests.current.has(slug)) return;
            styleRequests.current.add(slug);
            fetchStyle(slug).then(
                (style) => {
                    setDetails((current) => new Map(current).set(slug, style));
                    warmStageImage(style);
                },
                () => {
                    styleRequests.current.delete(slug);
                    setFailed((current) => new Set(current).add(slug));
                },
            );
        },
        [setDetails, setFailed],
    );

    const styles = lists.get(filterKey);
    const list: ShowroomList = styles
        ? { status: "ready", styles }
        : listErrors.has(filterKey)
          ? { status: "error" }
          : { status: "loading" };

    // A list not fetched yet, e.g. after going back to an address from another visit.
    useEffect(() => {
        if (!lists.has(filterKey) && !listErrors.has(filterKey)) loadList(filter);
    }, [filter, filterKey, lists, listErrors, loadList]);

    const activeSlug = slugFromPath(pathname) ?? styles?.[0]?.slug ?? null;
    const activeStyle = activeSlug ? details.get(activeSlug) : undefined;
    const index = styles && activeSlug ? styles.findIndex((s) => s.slug === activeSlug) : -1;
    const prevSlug = index > 0 ? styles![index - 1]!.slug : null;
    const nextSlug = styles ? (styles[index + 1]?.slug ?? null) : null;

    useEffect(() => {
        if (activeSlug && !failed.has(activeSlug)) loadStyle(activeSlug);
    }, [activeSlug, failed, loadStyle]);

    // Once the shown style is in, fetch its neighbours so the next swipe is instant.
    useEffect(() => {
        if (!activeStyle) return;
        if (prevSlug) loadStyle(prevSlug);
        if (nextSlug) loadStyle(nextSlug);
    }, [activeStyle, prevSlug, nextSlug, loadStyle]);

    const show = (slug: string) => {
        setFailed((current) => without(current, slug));
        // Replaced, not pushed: Back returns to the grid, not through every style seen.
        window.history.replaceState(null, "", styleHref(slug, filter));
    };

    const retry = () => {
        setListErrors((current) => without(current, filterKey));
        if (activeSlug) setFailed((current) => without(current, activeSlug));
    };

    return {
        filter,
        list,
        activeSlug,
        activeCard: index >= 0 ? styles![index] : undefined,
        activeStyle,
        activeFailed: !!activeSlug && failed.has(activeSlug),
        position: styles && index >= 0 ? { index, total: styles.length } : null,
        prevSlug,
        nextSlug,
        show,
        retry,
        prefetch: loadStyle,
    };
}
