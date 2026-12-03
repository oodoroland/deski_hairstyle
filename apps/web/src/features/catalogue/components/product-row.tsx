"use client";

import Link from "next/link";
import { ImageIcon, Pencil, Trash2 } from "lucide-react";
import { formatDate } from "@/lib/format-date";
import { formatNaira } from "@/lib/money";
import { listingState, type ProductListItem, type StockStatus } from "../catalogue-schemas";
import styles from "./product-list.module.css";

const STATUS_LABELS: Record<StockStatus, string> = {
    in: "In Stock",
    low: "Low Stock",
    out: "Out of Stock",
};

type ProductRowProps = {
    product: ProductListItem;
    onDelete: (product: ProductListItem) => void;
    isDeleting: boolean;
};

export function ProductRow({ product, onDelete, isDeleting }: ProductRowProps) {
    const href = `/dashboard/products/${product.id}`;
    const onSale = product.priceKobo !== null && product.compareAtPriceKobo !== null;
    const listing = listingState(product);

    return (
        <tr>
            <td>
                <div className={styles.productCell}>
                    <span className={styles.thumb} aria-hidden>
                        {product.coverThumbUrl ? (
                            // Cloudinary thumbnail, already sized.
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={product.coverThumbUrl} alt="" loading="lazy" />
                        ) : (
                            <ImageIcon size={22} strokeWidth={1.5} />
                        )}
                    </span>
                    <div className={styles.productText}>
                        <span className={styles.nameRow}>
                            <Link href={href} className={styles.productName}>
                                {product.name}
                            </Link>
                            {listing !== "published" && (
                                <span className={styles.listingBadge}>
                                    {listing === "draft" ? "Draft" : "Scheduled"}
                                </span>
                            )}
                        </span>
                        <span className={styles.meta}>
                            {product.sku && <>SKU: {product.sku}</>}
                            {product.variantCount > 1 && <> · {product.variantCount} variants</>}
                        </span>
                    </div>
                </div>
            </td>
            <td>
                {product.category ? (
                    <span className={styles.categoryBadge}>{product.category.name}</span>
                ) : (
                    <span className={styles.meta}>—</span>
                )}
            </td>
            <td>
                {product.priceKobo === null ? (
                    <span className={styles.meta}>—</span>
                ) : (
                    <div className={styles.price}>
                        <span className={onSale ? styles.salePrice : undefined}>
                            {formatNaira(product.priceKobo)}
                        </span>
                        {onSale && (
                            <s className={styles.oldPrice}>
                                <span className="visually-hidden">Old price </span>
                                {formatNaira(product.compareAtPriceKobo!)}
                            </s>
                        )}
                    </div>
                )}
            </td>
            <td className={styles.stock}>{product.onHand}</td>
            <td>
                <span className={`${styles.status} ${styles[`status_${product.stockStatus}`]}`}>
                    {STATUS_LABELS[product.stockStatus]}
                </span>
            </td>
            <td className={styles.updated}>
                <time dateTime={product.updatedAt}>{formatDate(product.updatedAt)}</time>
            </td>
            <td>
                <div className={styles.rowActions}>
                    <Link
                        href={href}
                        className={styles.iconButton}
                        aria-label={`Edit ${product.name}`}
                    >
                        <Pencil size={20} strokeWidth={1.75} aria-hidden />
                    </Link>
                    <button
                        type="button"
                        className={`${styles.iconButton} ${styles.danger}`}
                        onClick={() => onDelete(product)}
                        disabled={isDeleting}
                        aria-label={`Delete ${product.name}`}
                    >
                        <Trash2 size={20} strokeWidth={1.75} aria-hidden />
                    </button>
                </div>
            </td>
        </tr>
    );
}
