"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Boxes,
    FolderTree,
    LayoutDashboard,
    LogOut,
    MessageSquareQuote,
    Package,
    Scissors,
    Settings,
    ShoppingBag,
    Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import styles from "./dashboard-shell.module.css";

/** Only sections that exist. New phases add their entry here. */
const NAV_ITEMS = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/orders", label: "Orders", icon: ShoppingBag, exact: false },
    { href: "/dashboard/products", label: "Products", icon: Package, exact: false },
    { href: "/dashboard/stock", label: "Stock", icon: Boxes, exact: false },
    { href: "/dashboard/categories", label: "Categories", icon: FolderTree, exact: false },
    { href: "/dashboard/customers", label: "Customers", icon: Users, exact: false },
    { href: "/dashboard/reviews", label: "Reviews", icon: MessageSquareQuote, exact: false },
    { href: "/dashboard/settings", label: "Settings", icon: Settings, exact: false },
] as const;

type DashboardShellProps = {
    email: string;
    onLogout: () => void;
    isLoggingOut: boolean;
    logoutError: string;
    children: ReactNode;
};

export function DashboardShell(props: DashboardShellProps) {
    const pathname = usePathname();
    const isActive = (href: string, exact: boolean) =>
        exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

    return (
        <div className={styles.shell}>
            <aside className={styles.sidebar}>
                <p className={styles.brand}>
                    <span className={styles.mark} aria-hidden>
                        <Scissors size={18} strokeWidth={1.75} />
                    </span>
                    Deski Hairstyle
                </p>
                <nav aria-label="Dashboard" className={styles.nav}>
                    {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => (
                        <Link
                            key={href}
                            href={href}
                            className={styles.link}
                            aria-current={isActive(href, exact) ? "page" : undefined}
                        >
                            <Icon size={18} strokeWidth={1.75} aria-hidden />
                            {label}
                        </Link>
                    ))}
                </nav>
                <div className={styles.account}>
                    <p className={styles.email} title={props.email}>
                        {props.email}
                    </p>
                    <Button
                        variant="secondary"
                        icon={LogOut}
                        onClick={props.onLogout}
                        isLoading={props.isLoggingOut}
                    >
                        {props.isLoggingOut ? "Signing out…" : "Sign out"}
                    </Button>
                    {props.logoutError && (
                        <p role="alert" className={styles.error}>
                            {props.logoutError}
                        </p>
                    )}
                </div>
            </aside>
            <main className={styles.main}>{props.children}</main>
        </div>
    );
}
