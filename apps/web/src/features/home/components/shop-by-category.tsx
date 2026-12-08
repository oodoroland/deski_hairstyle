import Image from "next/image";
import Link from "next/link";
import { ImageOff } from "lucide-react";
import { getShop } from "@/features/shop/shop-api";
import { publicImage } from "../public-image";
import sectionStyles from "./home-section.module.css";
import { SectionHead } from "./section-head";
import styles from "./shop-by-category.module.css";

/**
 * The owner's categories (body wave, straight, curly...) as picture tiles,
 * each opening its list. Only categories with styles come from the API; with
 * none, the section is left out. A tile shows public/home/categories/<slug>
 * .webp|jpg|png when present, else the photo of the category's newest style.
 */
export async function ShopByCategory() {
    const { categories } = await getShop();
    if (!categories.length) return null;

    return (
        <section className={sectionStyles.section} aria-labelledby="categories-title">
            <SectionHead
                id="categories-title"
                title="Shop by Hair Type"
                link={{ href: "/styles", label: "View all styles" }}
            />
            <ul className={styles.tiles}>
                {categories.map((category) => {
                    const picture = publicImage("categories", category.slug);
                    return (
                        <li key={category.slug}>
                            <Link
                                href={`/styles?category=${category.slug}`}
                                className={styles.tile}
                            >
                                <span
                                    className={styles.photo}
                                    data-cutout={picture ? true : undefined}
                                >
                                    {picture ? (
                                        <Image src={picture} alt="" fill sizes="160px" />
                                    ) : category.imageUrl ? (
                                        // oxlint-disable-next-line nextjs/no-img-element -- Cloudinary sizes, compresses and watermarks it
                                        <img
                                            src={category.imageUrl}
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
                                <span className={styles.name}>{category.name}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

/** Holds the section's space while the shop loads, so the page does not jump. */
export function ShopByCategoryPlaceholder() {
    return (
        <div className={sectionStyles.section} aria-hidden>
            <div className={styles.placeholderHead} />
            <ul className={styles.tiles}>
                {Array.from({ length: 6 }, (_, i) => (
                    <li key={i} className={styles.placeholderTile} />
                ))}
            </ul>
        </div>
    );
}
