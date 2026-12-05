import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUp, Phone } from "lucide-react";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/ui/brand-icons";
import { TRUST_ICON_COMPONENTS } from "@/features/settings/components/trust-icons";
import { adviceMessage, whatsAppLink } from "../order-message";
import type { Shop } from "../shop-schemas";
import { COLLECTIONS } from "../style-filter";
import styles from "./shop-footer.module.css";

/** Read per render on the server, so the year turns over without a deploy. */
function currentYear(): number {
    return new Date().getFullYear();
}

type Social = { href: string; label: string; icon: ReactNode };

/** Only the channels the owner has filled in. Handles are stored without "@". */
function socials(shop: Shop): Social[] {
    const list: Social[] = [];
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

function LinkColumn({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <nav className={styles.column} aria-labelledby={id}>
            <h2 id={id} className={styles.heading}>
                {title}
            </h2>
            <ul className={styles.links}>{children}</ul>
        </nav>
    );
}

/**
 * The foot of every shop page: the shop's promises from Settings, a person to
 * talk to, then ways back into the shop. Links only to pages that exist.
 */
export function ShopFooter({ shop }: { shop: Shop }) {
    const channels = socials(shop);
    return (
        <footer className={styles.footer}>
            {shop.trustItems.length > 0 && (
                <ul className={styles.promises} aria-label="Shopping with us">
                    {shop.trustItems.map((item) => {
                        const Icon = TRUST_ICON_COMPONENTS[item.icon];
                        return (
                            <li key={`${item.icon}-${item.title}`}>
                                <span className={styles.promiseIcon}>
                                    <Icon size={20} aria-hidden />
                                </span>
                                <span>
                                    <strong>{item.title}</strong>
                                    {item.text && <span>{item.text}</span>}
                                </span>
                            </li>
                        );
                    })}
                </ul>
            )}

            <div className={styles.inner}>
                <div className={styles.brand}>
                    <p className={styles.name}>{shop.name}</p>
                    <p className={styles.tagline}>
                        {shop.tagline || "Premium human hair wigs. Real hair, real looks."}
                    </p>
                    {shop.whatsappPhone && (
                        <a
                            className={styles.chat}
                            href={whatsAppLink(shop.whatsappPhone, adviceMessage())}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <WhatsAppIcon size={18} />
                            Chat on WhatsApp
                        </a>
                    )}
                    {shop.contactPhone && (
                        <a
                            className={styles.phone}
                            href={`tel:${shop.contactPhone.replace(/\s+/g, "")}`}
                        >
                            <Phone size={16} aria-hidden />
                            {shop.contactPhone}
                        </a>
                    )}
                    {channels.length > 0 && (
                        <ul className={styles.socials} aria-label="Follow us">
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

                <LinkColumn id="footer-shop" title="Shop">
                    <li>
                        <Link href="/styles">All styles</Link>
                    </li>
                    {COLLECTIONS.map((c) => (
                        <li key={c.key}>
                            <Link href={`/styles?collection=${c.key}`}>{c.label}</Link>
                        </li>
                    ))}
                </LinkColumn>

                {shop.categories.length > 0 && (
                    <LinkColumn id="footer-categories" title="Categories">
                        {shop.categories.map((c) => (
                            <li key={c.slug}>
                                <Link href={`/styles?category=${c.slug}`}>{c.name}</Link>
                            </li>
                        ))}
                    </LinkColumn>
                )}

                <LinkColumn id="footer-help" title="Help">
                    <li>
                        <Link href="/reviews">Customer looks</Link>
                    </li>
                    <li>
                        <Link href="/#questions">Questions</Link>
                    </li>
                </LinkColumn>
            </div>

            <div className={styles.bottom}>
                <p>
                    © {currentYear()} {shop.name}. All rights reserved.
                </p>
                <a href="#" className={styles.top}>
                    Back to top
                    <ArrowUp size={16} aria-hidden />
                </a>
            </div>
        </footer>
    );
}
