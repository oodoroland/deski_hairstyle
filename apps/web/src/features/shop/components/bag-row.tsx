import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { formatNaira } from "@/lib/money";
import { MAX_QUANTITY, removeFromBag, setQuantity, type BagLine } from "../bag/bag-store";
import type { BagItemDetails } from "../shop-schemas";
import styles from "./bag-row.module.css";

type BagRowProps = {
    line: BagLine;
    /** Undefined while loading, or once checked when the version is no longer on sale. */
    item: BagItemDetails | undefined;
    isChecked: boolean;
    onFollowLink: () => void;
};

/** One version in the bag. Sold-out and withdrawn ones stay listed, marked, until removed. */
export function BagRow({ line, item, isChecked, onFollowLink }: BagRowProps) {
    const name = item?.style.name ?? "item";
    const unavailable = item ? !item.inStock : isChecked;

    return (
        <li className={styles.row} data-unavailable={unavailable || undefined}>
            <span className={styles.thumb}>
                {item?.style.imageUrl && (
                    // oxlint-disable-next-line nextjs/no-img-element -- Cloudinary thumbnail
                    <img src={item.style.imageUrl} alt="" />
                )}
            </span>
            <div className={styles.info}>
                {item ? (
                    <Link
                        href={`/styles/${item.style.slug}`}
                        className={styles.name}
                        onClick={onFollowLink}
                    >
                        {item.style.name}
                    </Link>
                ) : (
                    <span className={styles.name}>
                        {isChecked ? "No longer available" : "Loading"}
                    </span>
                )}
                {item && item.label !== "Standard" && (
                    <span className={styles.label}>{item.label}</span>
                )}
                {item && !item.inStock && <span className={styles.soldOut}>Sold out</span>}
                <div className={styles.controls}>
                    {item?.inStock && (
                        <div
                            className={styles.quantity}
                            role="group"
                            aria-label={`Quantity of ${name}`}
                        >
                            <button
                                type="button"
                                onClick={() => setQuantity(line.variantId, line.quantity - 1)}
                                disabled={line.quantity <= 1}
                                aria-label="One fewer"
                            >
                                <Minus size={16} aria-hidden />
                            </button>
                            <output aria-live="polite">{line.quantity}</output>
                            <button
                                type="button"
                                onClick={() => setQuantity(line.variantId, line.quantity + 1)}
                                disabled={line.quantity >= MAX_QUANTITY}
                                aria-label="One more"
                            >
                                <Plus size={16} aria-hidden />
                            </button>
                        </div>
                    )}
                    <button
                        type="button"
                        className={styles.remove}
                        onClick={() => removeFromBag(line.variantId)}
                        aria-label={`Remove ${name} from bag`}
                    >
                        <Trash2 size={16} aria-hidden />
                        <span>Remove</span>
                    </button>
                </div>
            </div>
            {item?.inStock && (
                <span className={styles.lineTotal}>
                    {formatNaira(item.priceKobo * line.quantity)}
                </span>
            )}
        </li>
    );
}
