"use client";

import {
    Award,
    LayoutGrid,
    Loader2,
    Sparkles,
    Tag,
    Truck,
    Wallet,
    type LucideIcon,
} from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { LOOKS } from "../looks";
import type { Shop } from "../shop-schemas";
import {
    ALL_STYLES,
    COLLECTIONS,
    filterQuery,
    sameFilter,
    type StyleFilter,
} from "../style-filter";
import styles from "./style-filters.module.css";

export type Choice = { filter: StyleFilter; label: string; count?: number; icon: LucideIcon };

const COLLECTION_ICONS: Record<string, LucideIcon> = {
    "best-sellers": Award,
    "new-arrivals": Sparkles,
    "in-stock": Truck,
    "under-100k": Wallet,
};

/**
 * All (with the count, so the range shows), the collections, the looks that
 * have styles, then the shop's categories; the price collection last.
 */
export function filterChoices(shop: Pick<Shop, "categories" | "styleCount" | "looks">): Choice[] {
    const collections = COLLECTIONS.map((c) => ({
        filter: { kind: "collection", key: c.key } as const,
        label: c.label,
        icon: COLLECTION_ICONS[c.key] ?? Tag,
    }));
    return [
        { filter: ALL_STYLES, label: "All styles", count: shop.styleCount, icon: LayoutGrid },
        ...collections.slice(0, 3),
        ...LOOKS.filter((look) => shop.looks.some((l) => l.slug === look.slug)).map((look) => ({
            filter: { kind: "look", slug: look.slug } as const,
            label: look.label,
            icon: look.icon,
        })),
        ...shop.categories.map((c) => ({
            filter: { kind: "category", slug: c.slug } as const,
            label: c.name,
            icon: Tag,
        })),
        ...collections.slice(3),
    ];
}

/** A filter's name, as its choice shows it: "Best sellers", "Body wave". */
export function filterLabel(choices: Choice[], filter: StyleFilter): string {
    return choices.find((choice) => sameFilter(choice.filter, filter))?.label ?? "All styles";
}

/** The choice's icon, or a spinner while its list loads. Must sit inside the Link. */
function ChoiceIcon({ icon: Icon }: { icon: LucideIcon }) {
    const { pending } = useLinkStatus();
    return pending ? (
        <Loader2 size={18} className={styles.spin} aria-hidden />
    ) : (
        <Icon size={18} aria-hidden />
    );
}

/**
 * The grid's filters: a sideways row of chips on phones, a list down the side
 * on wide screens. Each is a link, so a filter has its own address.
 */
export function StyleFilters({ choices, active }: { choices: Choice[]; active: StyleFilter }) {
    return (
        <nav className={styles.filters} aria-labelledby="filters-title">
            <div className={styles.intro}>
                <h1 id="filters-title" className={styles.title}>
                    Explore styles
                </h1>
                <p className={styles.text}>
                    Watch each style in motion, choose your length, and order on WhatsApp.
                </p>
            </div>
            <ul className={styles.list}>
                {choices.map(({ filter, label, count, icon }) => (
                    <li key={filterQuery(filter) || "all"}>
                        <Link
                            href={`/styles${filterQuery(filter)}`}
                            className={styles.choice}
                            aria-current={sameFilter(filter, active) || undefined}
                            scroll={false}
                        >
                            <ChoiceIcon icon={icon} />
                            {label}
                            {count ? <span className={styles.count}>({count})</span> : null}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
