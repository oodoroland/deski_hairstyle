"use client";

import { useEffect, useState } from "react";
import { Check, ShoppingBag, Zap } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { formatNaira } from "@/lib/money";
import { addToBag } from "../bag/bag-store";
import { questionMessage, whatsAppLink } from "../order-message";
import { useShop } from "../shop-context";
import { usePageUrl } from "../use-page-url";
import type { Style } from "../shop-schemas";
import { initialVariant } from "../variant-choice";
import { MediaList } from "./media-list";
import { OptionPicker } from "./option-picker";
import { StyleDetails } from "./style-details";
import { StyleReviews } from "./style-reviews";
import { TrustStrip } from "./trust-strip";
import styles from "./style-panel.module.css";

type StylePanelProps = {
    hairStyle: Style;
    mediaIndex: number;
    onMediaChange: (index: number) => void;
};

/**
 * Name, price, choices and buying for the style on the stage. Keyed by the
 * style, so a new style starts on its default version. On phones the buy
 * buttons sit in a bar at the bottom.
 */
export function StylePanel({ hairStyle, mediaIndex, onMediaChange }: StylePanelProps) {
    const { shop, openBag } = useShop();
    const [selected, setSelected] = useState(() => initialVariant(hairStyle.variants));
    const [notice, setNotice] = useState<{ text: string; added: boolean } | null>(null);

    useEffect(() => {
        if (!notice) return;
        const timer = window.setTimeout(() => setNotice(null), 2500);
        return () => window.clearTimeout(timer);
    }, [notice]);

    const pageUrl = usePageUrl(`/styles/${hairStyle.slug}`);
    const add = (thenOpen: boolean) => {
        if (!selected) return;
        if (!addToBag(selected.id)) {
            setNotice({ text: "Your bag is full. Send this order first.", added: false });
            openBag();
            return;
        }
        if (thenOpen) openBag();
        else setNotice({ text: "Added to your bag", added: true });
    };
    const canBuy = !!selected?.inStock;
    const onSale = selected?.compareAtPriceKobo && selected.compareAtPriceKobo > selected.priceKobo;
    const price = selected ? (
        <span className={styles.price}>
            {formatNaira(selected.priceKobo)}
            {onSale && <s className={styles.was}>{formatNaira(selected.compareAtPriceKobo!)}</s>}
        </span>
    ) : null;

    return (
        <section className={styles.panel} aria-labelledby="style-name">
            {hairStyle.category && <p className={styles.eyebrow}>{hairStyle.category.name}</p>}
            <h1 id="style-name" className={styles.name}>
                {hairStyle.name}
            </h1>
            {price ?? <p className={styles.unavailable}>Not available right now</p>}

            {selected && (
                <OptionPicker hairStyle={hairStyle} selected={selected} onSelect={setSelected} />
            )}

            {selected && (
                <p className={styles.stock} data-in-stock={canBuy || undefined}>
                    {canBuy ? "In stock" : "Sold out"}
                </p>
            )}

            <div className={styles.actions}>
                <div className={styles.barPrice}>{price}</div>
                {canBuy ? (
                    <>
                        <button type="button" className={styles.primary} onClick={() => add(false)}>
                            {notice?.added ? (
                                <Check size={18} aria-hidden />
                            ) : (
                                <ShoppingBag size={18} aria-hidden />
                            )}
                            {notice?.added ? "Added" : "Add to bag"}
                        </button>
                        <button
                            type="button"
                            className={styles.secondary}
                            onClick={() => add(true)}
                        >
                            <Zap size={18} aria-hidden />
                            Buy now
                        </button>
                    </>
                ) : (
                    <button type="button" className={styles.primary} disabled>
                        Sold out
                    </button>
                )}
            </div>
            <p className={styles.notice} role="status">
                {notice?.text}
            </p>

            <MediaList media={hairStyle.media} activeIndex={mediaIndex} onChoose={onMediaChange} />

            <StyleReviews reviews={hairStyle.reviews} />

            {shop.whatsappPhone && (
                <a
                    className={styles.help}
                    href={whatsAppLink(
                        shop.whatsappPhone,
                        questionMessage(hairStyle.name, pageUrl),
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <WhatsAppIcon size={22} />
                    <span>
                        <strong>
                            {canBuy ? "Not sure about this style?" : "Want it when it's back?"}
                        </strong>
                        <span className={styles.helpText}>Chat with us on WhatsApp</span>
                    </span>
                </a>
            )}

            <TrustStrip items={shop.trustItems} />
            <StyleDetails features={hairStyle.features} description={hairStyle.description} />
        </section>
    );
}
