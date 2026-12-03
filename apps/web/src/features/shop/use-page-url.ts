import { useSyncExternalStore } from "react";

const noSubscription = () => () => undefined;

/**
 * A shop page's full address. The server does not know which domain the
 * shopper used, so it renders the path and the browser fills in the rest.
 */
export function usePageUrl(path: string): string {
    return useSyncExternalStore(
        noSubscription,
        () => `${window.location.origin}${path}`,
        () => path,
    );
}
