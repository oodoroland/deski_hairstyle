"use client";

import Link from "next/link";
import { Suspense } from "react";
import type { ShopLink } from "../shop-links";
import { useCurrentHref } from "../use-current-href";
import styles from "./shop-nav.module.css";

function NavList({ links, current }: { links: ShopLink[]; current: string | null }) {
    return (
        <ul className={styles.list}>
            {links.map((link) => (
                <li key={link.href}>
                    <Link
                        href={link.href}
                        className={styles.link}
                        aria-current={link.href === current ? "page" : undefined}
                    >
                        {link.label}
                    </Link>
                </li>
            ))}
        </ul>
    );
}

function CurrentNavList({ links }: { links: ShopLink[] }) {
    return <NavList links={links} current={useCurrentHref()} />;
}

/** The header's links on wide screens; phones use the menu instead. */
export function ShopNav({ links }: { links: ShopLink[] }) {
    return (
        <nav className={styles.nav} aria-label="Shop">
            <Suspense fallback={<NavList links={links} current={null} />}>
                <CurrentNavList links={links} />
            </Suspense>
        </nav>
    );
}
