"use client";

import { useEffect, useRef } from "react";
import { ShoppingBag, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { formatNaira } from "@/lib/money";
import { useBag } from "../bag/bag-store";
import { useBagItems } from "../bag/use-bag-items";
import { orderMessage, whatsAppLink } from "../order-message";
import { useShop } from "../shop-context";
import { usePageUrl } from "../use-page-url";
import { BagRow } from "./bag-row";
import styles from "./bag-sheet.module.css";

/**
 * The bag: a sheet from the bottom on phones, from the side on wide screens.
 * Until website checkout exists, the order is sent to the shop on WhatsApp.
 */
export function BagSheet() {
    const { shop, isBagOpen, closeBag } = useShop();
    const ref = useRef<HTMLDialogElement>(null);
    const lines = useBag();
    const details = useBagItems(lines, isBagOpen);
    const origin = usePageUrl("");

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (isBagOpen && !dialog.open) dialog.showModal();
        if (!isBagOpen && dialog.open) dialog.close();
    }, [isBagOpen]);

    const rows = lines.map((line) => ({
        line,
        item: details.status === "ready" ? details.byId.get(line.variantId) : undefined,
    }));
    const buyable = rows.filter((row) => row.item?.inStock);
    const totalKobo = buyable.reduce((sum, r) => sum + r.item!.priceKobo * r.line.quantity, 0);
    const message = orderMessage(
        shop.name,
        buyable.map(({ line, item }) => ({
            name: item!.style.name,
            label: item!.label,
            quantity: line.quantity,
            priceKobo: item!.priceKobo,
            url: `${origin}/styles/${item!.style.slug}`,
        })),
    );

    return (
        <dialog
            ref={ref}
            className={styles.sheet}
            aria-labelledby="bag-title"
            onClose={closeBag}
            onClick={(event) => {
                // A tap on the dimmed backdrop (the dialog itself, outside its panel) closes it.
                if (event.target === event.currentTarget) closeBag();
            }}
        >
            <div className={styles.panel}>
                <header className={styles.header}>
                    <h2 id="bag-title">Your bag</h2>
                    <button
                        type="button"
                        className={styles.close}
                        onClick={closeBag}
                        aria-label="Close bag"
                    >
                        <X size={20} aria-hidden />
                    </button>
                </header>

                {lines.length === 0 ? (
                    <div className={styles.empty}>
                        <ShoppingBag size={32} aria-hidden />
                        <p>Your bag is empty.</p>
                        <button type="button" className={styles.secondary} onClick={closeBag}>
                            Keep browsing
                        </button>
                    </div>
                ) : (
                    <>
                        {details.status === "error" && (
                            <p className={styles.problem} role="alert">
                                We could not load the latest prices. Check your connection and open
                                the bag again.
                            </p>
                        )}
                        <ul className={styles.list}>
                            {rows.map(({ line, item }) => (
                                <BagRow
                                    key={line.variantId}
                                    line={line}
                                    item={item}
                                    isChecked={details.status === "ready"}
                                    onFollowLink={closeBag}
                                />
                            ))}
                        </ul>

                        <footer className={styles.footer}>
                            <div className={styles.total}>
                                <span>Total</span>
                                <strong>
                                    {details.status === "ready"
                                        ? formatNaira(totalKobo)
                                        : "Checking prices"}
                                </strong>
                            </div>
                            {shop.whatsappPhone ? (
                                <a
                                    className={styles.primary}
                                    href={whatsAppLink(shop.whatsappPhone, message)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-disabled={!buyable.length || undefined}
                                    onClick={(event) => {
                                        if (!buyable.length) event.preventDefault();
                                    }}
                                >
                                    <WhatsAppIcon size={20} />
                                    Send order on WhatsApp
                                </a>
                            ) : (
                                <p className={styles.problem}>
                                    Ordering opens soon.
                                    {shop.contactPhone
                                        ? ` Call us on ${shop.contactPhone} to order.`
                                        : ""}
                                </p>
                            )}
                            <p className={styles.note}>
                                We confirm delivery and payment with you on WhatsApp.
                            </p>
                        </footer>
                    </>
                )}
            </div>
        </dialog>
    );
}
