import Image from "next/image";
import { ChartColumn, Package, ShoppingCart, type LucideIcon } from "lucide-react";
import heroImage from "../assets/login-hero.png";
import styles from "./login-hero.module.css";

const features: { icon: LucideIcon; label: string }[] = [
    { icon: Package, label: "Manage Products" },
    { icon: ShoppingCart, label: "Track Orders" },
    { icon: ChartColumn, label: "Monitor Sales" },
];

/** Decorative marketing panel. Hidden on small screens by the page layout. */
export function LoginHero() {
    return (
        <section className={styles.hero} aria-labelledby="login-hero-title">
            <Image
                src={heroImage}
                alt=""
                fill
                preload
                placeholder="blur"
                sizes="(min-width: 960px) 55vw, 1px"
                className={styles.image}
            />
            <div className={styles.overlay} aria-hidden />

            <div className={styles.content}>
                <p className={styles.eyebrow}>Deski Admin</p>
                <h2 id="login-hero-title" className={styles.title}>
                    Manage Your Hair Business With Ease
                </h2>
                <p className={styles.description}>
                    Products, orders, inventory, customers and more — all in one place.
                </p>

                <ul className={styles.features}>
                    {features.map(({ icon: Icon, label }) => (
                        <li key={label} className={styles.feature}>
                            <span className={styles.featureIcon} aria-hidden>
                                <Icon size={26} strokeWidth={1.5} />
                            </span>
                            {label}
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
