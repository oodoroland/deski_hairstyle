import Image from "next/image";
import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { adviceMessage, whatsAppLink } from "@/features/shop/order-message";
import { getShop } from "@/features/shop/shop-api";
import { publicImage } from "../public-image";
import sectionStyles from "./home-section.module.css";
import styles from "./help-banner.module.css";

/**
 * A person to help choose, on WhatsApp, then the shop's promises (delivery,
 * payment) from Settings. The banner needs the shop's WhatsApp number and is
 * left out without one; its picture is public/home/help/banner.webp|jpg|png,
 * and without one the text has the banner to itself.
 */
export async function HelpBanner() {
    const shop = await getShop();
    const image = publicImage("help", "banner");
    if (!shop.whatsappPhone && !shop.trustItems.length) return null;

    return (
        <section className={sectionStyles.section} aria-labelledby="help-title">
            {shop.whatsappPhone && (
                <div className={styles.banner} data-image={image ? true : undefined}>
                    {image && (
                        <div className={styles.media}>
                            <Image src={image} alt="" fill sizes="(min-width: 768px) 45vw, 100vw" />
                        </div>
                    )}
                    <div className={styles.text}>
                        <p className={styles.eyebrow}>Your personal hair guide</p>
                        <h2 id="help-title" className={styles.title}>
                            Not sure which wig to buy?
                        </h2>
                        <p className={styles.lead}>
                            Tell us what you&rsquo;re looking for. We&rsquo;ll help you find the
                            right hair for your style, budget and lifestyle.
                        </p>
                        <div className={styles.actions}>
                            <a
                                className={styles.primary}
                                href={whatsAppLink(shop.whatsappPhone, adviceMessage())}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <WhatsAppIcon size={18} />
                                Chat with a Hair Specialist
                            </a>
                            <Link href="/styles" className={styles.secondary}>
                                <LayoutGrid size={18} aria-hidden />
                                Browse all styles
                            </Link>
                        </div>
                    </div>
                </div>
            )}
            {!shop.whatsappPhone && (
                <h2 id="help-title" className="visually-hidden">
                    Shopping with us
                </h2>
            )}
        </section>
    );
}

/** Holds the section's space while the shop loads, so the page does not jump. */
export function HelpBannerPlaceholder() {
    return (
        <div className={sectionStyles.section} aria-hidden>
            <div className={styles.placeholder} />
        </div>
    );
}
