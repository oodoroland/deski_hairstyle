import { useSyncExternalStore } from "react";
import type { z } from "zod";

/**
 * A value kept in this browser only (the bag, saved styles), shared by every
 * component and tab that reads it. Where storage is blocked (some private
 * modes) it lasts for this visit only; a damaged value reads as empty.
 */
export function createLocalStore<T>(key: string, schema: z.ZodType<T>, empty: T) {
    const listeners = new Set<() => void>();
    let cached: { raw: string | null; value: T } = { raw: null, value: empty };
    let memoryRaw: string | null = null;

    function readRaw(): string | null {
        try {
            return window.localStorage.getItem(key);
        } catch {
            return memoryRaw;
        }
    }

    /** Same object until the stored value changes, as useSyncExternalStore requires. */
    function read(): T {
        const raw = readRaw();
        if (raw === cached.raw) return cached.value;
        let value = empty;
        if (raw !== null) {
            try {
                const parsed = schema.safeParse(JSON.parse(raw));
                if (parsed.success) value = parsed.data;
            } catch {
                // Not JSON: treated as empty.
            }
        }
        cached = { raw, value };
        return value;
    }

    function save(value: T) {
        const raw = JSON.stringify(value);
        try {
            window.localStorage.setItem(key, raw);
        } catch {
            memoryRaw = raw;
        }
        listeners.forEach((listener) => listener());
    }

    function subscribe(listener: () => void) {
        listeners.add(listener);
        // Another tab changed it.
        const onStorage = (event: StorageEvent) => {
            if (event.key === key) listener();
        };
        window.addEventListener("storage", onStorage);
        return () => {
            listeners.delete(listener);
            window.removeEventListener("storage", onStorage);
        };
    }

    function useValue(): T {
        return useSyncExternalStore(subscribe, read, () => empty);
    }

    return { read, save, useValue };
}
