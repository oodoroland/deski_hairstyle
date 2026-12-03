import Link from "next/link";
import type { ReactNode } from "react";
import { Phone } from "lucide-react";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/ui/brand-icons";
import { adviceMessage, whatsAppLink } from "../order-message";
import type { Shop } from "../shop-schemas";
import { COLLECTIONS } from "../style-filter";
import styles from "./shop-footer.module.css";

type Social = { href: string; label: string; icon: ReactNode };

/** Only the channels the owner has filled in. Handles are stored without "@". */
function socials(shop: Shop): Social[] {
    const list: Social[] = [];
    if (shop.whatsappPhone) {
        list.push({
            href: whatsAppLink(shop.whatsappPhone, adviceMessage()),
            label: "WhatsApp",
            icon: <WhatsAppIcon size={20} />,
        });
    }
    if (shop.instagramHandle) {
        list.push({
            href: `https://www.instagram.com/${shop.instagramHandle}`,
            label: "Instagram",
            icon: <InstagramIcon size={20} />,
        });
    }
    if (shop.tiktokHandle) {
        list.push({
            href: `https://www.tiktok.com/@${shop.tiktokHandle}`,
            label: "TikTok",
            icon: <TikTokIcon size={20} />,
        });
    }
    return list;
}

/** Ways into the shop and to reach the owner. Links only to pages that exist. */
export function ShopFooter({ shop }: { shop: Shop }) {
    const channels = socials(shop);
    return (
        <footer className={styles.footer}>
            <div className={styles.inner}>
                <div className={styles.brand}>
                    <p className={styles.name}>{shop.name}</p>
                    {shop.tagline && <p className={styles.tagline}>{shop.tagline}</p>}
                    {channels.length > 0 && (
                        <ul className={styles.socials}>
                            {channels.map((channel) => (
                                <li key={channel.label}>
                                    <a
                                        className={styles.social}
                                        href={channel.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={channel.label}
                                    >
                                        {channel.icon}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <nav className={styles.column} aria-labelledby="footer-shop">
                    <h2 id="footer-shop" className={styles.heading}>
                        Shop
                    </h2>
                    <ul className={styles.links}>
                        <li>
                            <Link href="/styles">All styles</Link>
                        </li>
                        {COLLECTIONS.map((c) => (
                            <li key={c.key}>
                                <Link href={`/styles?collection=${c.key}`}>{c.label}</Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                {shop.categories.length > 0 && (
                    <nav className={styles.column} aria-labelledby="footer-categories">
                        <h2 id="footer-categories" className={styles.heading}>
                            Categories
                        </h2>
                        <ul className={styles.links}>
                            {shop.categories.map((c) => (
                                <li key={c.slug}>
                                    <Link href={`/styles?category=${c.slug}`}>{c.name}</Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                )}

                {(shop.whatsappPhone || shop.contactPhone) && (
                    <div className={styles.column}>
                        <h2 className={styles.heading}>Talk to us</h2>
                        <ul className={styles.links}>
                            {shop.whatsappPhone && (
                                <li>
                                    <a
                                        className={styles.contact}
                                        href={whatsAppLink(shop.whatsappPhone, adviceMessage())}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <WhatsAppIcon size={18} />
                                        Chat on WhatsApp
                                    </a>
                                </li>
                            )}
                            {shop.contactPhone && (
                                <li>
                                    <a
                                        className={styles.contact}
                                        href={`tel:${shop.contactPhone.replace(/\s+/g, "")}`}
                                    >
                                        <Phone size={18} aria-hidden />
                                        {shop.contactPhone}
                                    </a>
                                </li>
                            )}
                        </ul>
                    </div>
                )}
            </div>
            <p className={styles.legal}>© {shop.name}</p>
        </footer>
    );
}
