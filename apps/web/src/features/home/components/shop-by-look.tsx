import { existsSync } from "node:fs";
import path from "node:path";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, ImageOff } from "lucide-react";
import { LOOKS } from "@/features/shop/looks";
import { getShop, listStyles } from "@/features/shop/shop-api";
import { COLLECTIONS } from "@/features/shop/style-filter";
import sectionStyles from "./home-section.module.css";
import { SectionHead } from "./section-head";
import styles from "./shop-by-look.module.css";

type Look = {
    href: string;
    name: string;
    /** A picture chosen for the tile, in public/home/looks/. */
    staticImage: string | null;
    /** Otherwise the photo of the newest style in it. */
    imageUrl: string | null;
    /** No styles in it yet: shown, but not a link. */
    isEmpty: boolean;
};

const UNDER_100K = COLLECTIONS.find((c) => c.key === "under-100k")!;
const IMAGE_DIR = path.join(process.cwd(), "public", "home", "looks");

/** public/home/looks/<name>.webp, .jpg or .png, if the owner has added one. */
function tileImage(name: string): string | null {
    const file = ["webp", "jpg", "png"]
        .map((ext) => `${name}.${ext}`)
        .find((candidate) => existsSync(path.join(IMAGE_DIR, candidate)));
    return file ? `/home/looks/${file}` : null;
}

/**
 * The looks (everyday, occasions, glueless), then the budget list, as tiles;
 * all four always show, and one with no styles yet reads "Coming soon" and is
 * not a link. Each shows its picture from public/home/looks/, else the
 * photo of its newest style. Server rendered, no JavaScript; pictures load as
 * they come into view.
 */
export async function ShopByLook() {
    const [shop, budget] = await Promise.all([
        getShop(),
        listStyles({ kind: "collection", key: UNDER_100K.key }),
    ]);
    const looks: Look[] = LOOKS.map((look) => {
        const found = shop.looks.find((l) => l.slug === look.slug);
        return {
            href: `/styles?look=${look.slug}`,
            name: look.label,
            staticImage: tileImage(look.slug),
            imageUrl: found?.imageUrl ?? null,
            isEmpty: !found,
        };
    });
    looks.push({
        href: `/styles?collection=${UNDER_100K.key}`,
        name: UNDER_100K.label,
        staticImage: tileImage(UNDER_100K.key),
        imageUrl: budget.find((card) => card.imageUrl)?.imageUrl ?? null,
        isEmpty: budget.length === 0,
    });

    return (
        <section className={sectionStyles.section} aria-labelledby="looks-title">
            <SectionHead
                id="looks-title"
                title="Shop by Look"
                subtitle="Find the perfect wig for your style, occasion or budget."
                link={{ href: "/styles", label: "View all styles" }}
            />
            <ul className={styles.tiles}>
                {looks.map((look) => {
                    const content = (
                        <>
                            <span className={styles.photo}>
                                {look.staticImage ? (
                                    <Image src={look.staticImage} alt="" fill sizes="160px" />
                                ) : look.imageUrl ? (
                                    // oxlint-disable-next-line nextjs/no-img-element -- Cloudinary sizes, compresses and watermarks it
                                    <img
                                        src={look.imageUrl}
                                        alt=""
                                        loading="lazy"
                                        decoding="async"
                                        width={480}
                                        height={600}
                                    />
                                ) : (
                                    <ImageOff size={22} aria-hidden />
                                )}
                            </span>
                            <span className={styles.name}>{look.name}</span>
                            {look.isEmpty ? (
                                <span className={styles.soon}>Coming soon</span>
                            ) : (
                                <span className={styles.go} aria-hidden>
                                    <ChevronRight size={18} />
                                </span>
                            )}
                        </>
                    );
                    return (
                        <li key={look.href}>
                            {look.isEmpty ? (
                                <div className={styles.tile} data-empty>
                                    {content}
                                </div>
                            ) : (
                                <Link href={look.href} className={styles.tile}>
                                    {content}
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

/** Holds the section's space while its data loads, so the page does not jump. */
export function ShopByLookPlaceholder() {
    return (
        <div className={sectionStyles.section} aria-hidden>
            <div className={styles.placeholderHead} />
            <ul className={styles.tiles}>
                {[0, 1, 2, 3].map((i) => (
                    <li key={i} className={styles.placeholderTile} />
                ))}
            </ul>
        </div>
    );
}
