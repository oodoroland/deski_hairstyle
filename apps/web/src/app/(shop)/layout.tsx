import type { ReactNode } from "react";
import { BagSheet } from "@/features/shop/components/bag-sheet";
import { SavedSheet } from "@/features/shop/components/saved-sheet";
import { ShopHeader } from "@/features/shop/components/shop-header";
import styles from "@/features/shop/components/shop-shell.module.css";
import { getShop } from "@/features/shop/shop-api";
import { ShopProvider } from "@/features/shop/shop-context";

/** The public shop's frame: header, bag and saved styles around every showroom page. */
export default async function StylesLayout({ children }: { children: ReactNode }) {
    const shop = await getShop();
    return (
        <ShopProvider shop={shop}>
            <div className={styles.shell}>
                <ShopHeader />
                {children}
                <BagSheet />
                <SavedSheet />
            </div>
        </ShopProvider>
    );
}
