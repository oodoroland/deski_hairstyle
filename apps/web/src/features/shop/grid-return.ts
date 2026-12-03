/**
 * Whether the style page was opened from the grid in this visit, and from
 * which list. If so, its back link goes back in history, so the grid shows
 * where the shopper left it; otherwise (a shared link) it opens the grid.
 */
let openedFrom: string | null = null;

export function markOpenedFromGrid(filterQuery: string) {
    openedFrom = filterQuery;
}

export function openedFromGrid(filterQuery: string): boolean {
    return openedFrom === filterQuery;
}
