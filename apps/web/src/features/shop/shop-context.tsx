"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Shop } from "./shop-schemas";

type ShopContextValue = {
    shop: Shop;
    isBagOpen: boolean;
    openBag: () => void;
    closeBag: () => void;
    isSavedOpen: boolean;
    openSaved: () => void;
    closeSaved: () => void;
    isMenuOpen: boolean;
    openMenu: () => void;
    closeMenu: () => void;
};

type Sheet = "bag" | "saved" | "menu";

const ShopContext = createContext<ShopContextValue | null>(null);

/**
 * The shop's details (from the server) and which sheet is open, the bag,
 * the saved styles or the menu (one at a time), for every shop page.
 */
export function ShopProvider({ shop, children }: { shop: Shop; children: ReactNode }) {
    const [sheet, setSheet] = useState<Sheet | null>(null);
    const value = useMemo(() => {
        const closeIf = (name: Sheet) => () => setSheet((open) => (open === name ? null : open));
        return {
            shop,
            isBagOpen: sheet === "bag",
            openBag: () => setSheet("bag"),
            closeBag: closeIf("bag"),
            isSavedOpen: sheet === "saved",
            openSaved: () => setSheet("saved"),
            closeSaved: closeIf("saved"),
            isMenuOpen: sheet === "menu",
            openMenu: () => setSheet("menu"),
            closeMenu: closeIf("menu"),
        };
    }, [shop, sheet]);
    return <ShopContext value={value}>{children}</ShopContext>;
}

export function useShop(): ShopContextValue {
    const value = useContext(ShopContext);
    if (!value) throw new Error("useShop must be used inside ShopProvider.");
    return value;
}
