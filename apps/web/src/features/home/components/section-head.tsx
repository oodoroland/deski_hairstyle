import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./section-head.module.css";

type SectionHeadProps = {
    /** Ties the heading to its section: `<section aria-labelledby={id}>`. */
    id: string;
    title: string;
    subtitle?: string;
    /** "View all" and the like, to the full list behind the section. */
    link?: { href: string; label: string };
    /** Extra controls on the right, such as row arrows. */
    children?: ReactNode;
};

/** The title row every home page section starts with. */
export function SectionHead({ id, title, subtitle, link, children }: SectionHeadProps) {
    return (
        <div className={styles.head}>
            <div className={styles.text}>
                <h2 id={id} className={styles.title}>
                    {title}
                </h2>
                {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
            </div>
            {(link || children) && (
                <div className={styles.end}>
                    {link && (
                        <Link href={link.href} className={styles.link}>
                            {link.label}
                            <ChevronRight size={18} aria-hidden />
                        </Link>
                    )}
                    {children}
                </div>
            )}
        </div>
    );
}
