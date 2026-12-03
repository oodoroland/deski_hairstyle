import type { ReactNode } from "react";
import { BagSheet } from "@/features/shop/components/bag-sheet";
import { SavedSheet } from "@/features/shop/components/saved-sheet";
import { ShopFooter } from "@/features/shop/components/shop-footer";
import { ShopHeader } from "@/features/shop/components/shop-header";
import { ShopMenu } from "@/features/shop/components/shop-menu";
import styles from "@/features/shop/components/shop-shell.module.css";
import { getShop } from "@/features/shop/shop-api";
import { ShopProvider } from "@/features/shop/shop-context";

/** The public shop's frame: header, menu, footer, bag and saved styles around every shop page. */
export default async function ShopLayout({ children }: { children: ReactNode }) {
    const shop = await getShop();
    return (
        <ShopProvider shop={shop}>
            <div className={styles.shell}>
                <ShopHeader />
                {children}
                <ShopFooter shop={shop} />
                <ShopMenu />
                <BagSheet />
                <SavedSheet />
            </div>
        </ShopProvider>
    );
}
