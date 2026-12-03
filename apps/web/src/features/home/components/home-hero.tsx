import Image from "next/image";
import Link from "next/link";
import { CircleCheck, Gem, Play, Truck, type LucideIcon } from "lucide-react";
import heroImage from "../../../../public/home/hero3.png";
import styles from "./home-hero.module.css";

const POINTS: { icon: LucideIcon; text: string }[] = [
    { icon: Gem, text: "100% Human Hair" },
    { icon: CircleCheck, text: "Natural Hairline" },
    { icon: Truck, text: "Fast Delivery" },
];

/**
 * The first screen: what the shop sells, the two ways in and three reasons to
 * trust it. One photo, the page's largest paint: fetched first, sized per
 * screen by next/image, with a blurred preview while it loads. Phones and
 * tablets show it above the text; wide screens behind it, the text on the
 * plain wall to the left.
 */
export function HomeHero() {
    return (
        <section className={styles.hero} aria-labelledby="hero-title">
            <div className={styles.media}>
                <Image
                    src={heroImage}
                    alt=""
                    fill
                    sizes="100vw"
                    placeholder="blur"
                    loading="eager"
                    fetchPriority="high"
                    className={styles.image}
                />
            </div>
            <div className={styles.text}>
                <p className={styles.eyebrow}>Premium human hair wigs</p>
                <h1 id="hero-title" className={styles.title}>
                    <span>Find a Look</span> <span>You&rsquo;ll Love</span>
                </h1>
                <p className={styles.lead}>
                    Real hair. Real looks. Shop premium wigs for everyday wear, special occasions
                    and more.
                </p>
                <div className={styles.actions}>
                    <Link href="/styles" className={styles.primary}>
                        <Play size={16} aria-hidden />
                        Explore styles
                    </Link>
                    <Link href="/styles?collection=new-arrivals" className={styles.secondary}>
                        New arrivals
                    </Link>
                </div>
                <ul className={styles.points}>
                    {POINTS.map(({ icon: Icon, text }) => (
                        <li key={text}>
                            <Icon size={18} aria-hidden />
                            {text}
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
