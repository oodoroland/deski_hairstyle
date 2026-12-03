"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef } from "react";
import { House, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { adviceMessage, whatsAppLink } from "../order-message";
import { useShop } from "../shop-context";
import { filterQuery } from "../style-filter";
import { useCurrentHref } from "../use-current-href";
import { filterChoices } from "./style-filters";
import styles from "./shop-menu.module.css";

type MenuLink = { href: string; label: string; count?: number; icon: typeof House };

function MenuLinks({ links, current }: { links: MenuLink[]; current: string | null }) {
    const { closeMenu } = useShop();
    return (
        <ul className={styles.list}>
            {links.map(({ href, label, count, icon: Icon }) => (
                <li key={href}>
                    <Link
                        href={href}
                        className={styles.link}
                        aria-current={href === current ? "page" : undefined}
                        onClick={closeMenu}
                    >
                        <Icon size={20} aria-hidden />
                        <span className={styles.label}>{label}</span>
                        {count !== undefined && <span className={styles.count}>{count}</span>}
                    </Link>
                </li>
            ))}
        </ul>
    );
}

function CurrentMenuLinks({ links }: { links: MenuLink[] }) {
    return <MenuLinks links={links} current={useCurrentHref()} />;
}

/** Phones and tablets: every way into the shop, in a panel from the left. */
export function ShopMenu() {
    const { shop, isMenuOpen, closeMenu } = useShop();
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (isMenuOpen && !dialog.open) dialog.showModal();
        if (!isMenuOpen && dialog.open) dialog.close();
    }, [isMenuOpen]);

    const links: MenuLink[] = [
        { href: "/", label: "Home", icon: House },
        ...filterChoices(shop).map((choice) => ({
            href: `/styles${filterQuery(choice.filter)}`,
            label: choice.label,
            count: choice.count,
            icon: choice.icon,
        })),
    ];

    return (
        <dialog
            ref={ref}
            className={styles.sheet}
            aria-label="Menu"
            onClose={closeMenu}
            onClick={(event) => {
                if (event.target === event.currentTarget) closeMenu();
            }}
        >
            <div className={styles.panel}>
                <header className={styles.header}>
                    <span className={styles.name}>{shop.name}</span>
                    <button
                        type="button"
                        className={styles.close}
                        onClick={closeMenu}
                        aria-label="Close menu"
                    >
                        <X size={20} aria-hidden />
                    </button>
                </header>
                <nav aria-label="Shop" className={styles.nav}>
                    <Suspense fallback={<MenuLinks links={links} current={null} />}>
                        <CurrentMenuLinks links={links} />
                    </Suspense>
                </nav>
                {shop.whatsappPhone && (
                    <a
                        className={styles.chat}
                        href={whatsAppLink(shop.whatsappPhone, adviceMessage())}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <WhatsAppIcon size={20} />
                        Not sure? Chat with us
                    </a>
                )}
            </div>
        </dialog>
    );
}
