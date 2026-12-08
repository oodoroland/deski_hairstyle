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
    Settings,
    ShoppingBag,
    Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/features/settings/settings-queries";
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
    const settings = useSettings().data?.settings;
    const isActive = (href: string, exact: boolean) =>
        exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

    return (
        <div className={styles.shell}>
            <aside className={styles.sidebar}>
                {/* The logo from Settings, else the shop's name; the space is held while it loads. */}
                <Link href="/dashboard" className={styles.brand}>
                    {settings?.logoUrl ? (
                        // oxlint-disable-next-line nextjs/no-img-element -- Cloudinary already sizes and compresses it
                        <img src={settings.logoUrl} alt={settings.name} className={styles.logo} />
                    ) : (
                        settings?.name
                    )}
                </Link>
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
