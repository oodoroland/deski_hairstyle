import Link from "next/link";
import { SearchX } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import styles from "@/features/shop/components/shop-message.module.css";
import { beforeBuyingMessage, whatsAppLink } from "@/features/shop/order-message";
import { getShop } from "@/features/shop/shop-api";

/** A style that is hidden, deleted or mistyped: lead back to the styles, or to the shop. */
export default async function StyleNotFound() {
    // The page still helps without the shop's number, so a failed read only drops that button.
    const whatsappPhone = await getShop()
        .then((shop) => shop.whatsappPhone)
        .catch(() => null);
    return (
        <main className={styles.message}>
            <SearchX size={36} aria-hidden />
            <h1>This style is not available</h1>
            <p>It may have sold out or been taken down. Have a look at our other styles.</p>
            <div className={styles.actions}>
                <Link href="/styles" className={styles.primary}>
                    Browse styles
                </Link>
                {whatsappPhone && (
                    <a
                        href={whatsAppLink(whatsappPhone, beforeBuyingMessage())}
                        className={styles.retry}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <WhatsAppIcon size={18} />
                        Ask us on WhatsApp
                    </a>
                )}
            </div>
        </main>
    );
}
