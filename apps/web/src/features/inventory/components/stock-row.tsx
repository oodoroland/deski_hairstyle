"use client";

import { useState } from "react";
import Link from "next/link";
import { History, PackagePlus, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { variantLabel } from "@/features/catalogue/catalogue-schemas";
import type { StockItem } from "../inventory-schemas";
import { MovementHistory } from "./movement-history";
import { StockChangeForm } from "./stock-change-form";
import styles from "./inventory.module.css";

type Panel = "restock" | "adjust" | "history" | null;

export function StockRow({ item }: { item: StockItem }) {
    const [panel, setPanel] = useState<Panel>(null);
    const label = `${item.productName} – ${variantLabel(item.options)}`;
    const toggle = (next: Panel) => setPanel((current) => (current === next ? null : next));

    return (
        <>
            <tr>
                <td>
                    <Link href={`/dashboard/products/${item.productId}`} className={styles.link}>
                        {item.productName}
                    </Link>
                    <div className={styles.muted}>{variantLabel(item.options)}</div>
                </td>
                <td className={`${styles.muted} ${styles.skuCell}`}>{item.sku}</td>
                <td>
                    <span className={styles.count}>{item.onHand}</span>
                    {item.reserved > 0 && (
                        <span className={styles.heldNote}>{item.reserved} held for orders</span>
                    )}
                    {item.isLow && <span className={styles.lowBadge}>Low</span>}
                    {!item.isActive && <span className={styles.inactiveBadge}>Inactive</span>}
                </td>
                <td className={styles.actionsCell}>
                    <div className={styles.actions}>
                        <Button
                            variant="secondary"
                            icon={PackagePlus}
                            aria-label={`Restock ${label}`}
                            aria-expanded={panel === "restock"}
                            onClick={() => toggle("restock")}
                        >
                            <span className={styles.actionLabel}>Restock</span>
                        </Button>
                        <Button
                            variant="secondary"
                            icon={SlidersHorizontal}
                            aria-label={`Adjust ${label}`}
                            aria-expanded={panel === "adjust"}
                            onClick={() => toggle("adjust")}
                        >
                            <span className={styles.actionLabel}>Adjust</span>
                        </Button>
                        <Button
                            variant="secondary"
                            icon={History}
                            aria-label={`History of ${label}`}
                            aria-expanded={panel === "history"}
                            onClick={() => toggle("history")}
                        />
                    </div>
                </td>
            </tr>
            {panel && (
                <tr className={styles.panelRow}>
                    <td colSpan={4}>
                        {panel === "history" ? (
                            <MovementHistory variantId={item.variantId} />
                        ) : (
                            <StockChangeForm
                                key={panel}
                                variantId={item.variantId}
                                mode={panel}
                                onCancel={() => setPanel(null)}
                                onDone={() => setPanel(null)}
                            />
                        )}
                    </td>
                </tr>
            )}
        </>
    );
}
