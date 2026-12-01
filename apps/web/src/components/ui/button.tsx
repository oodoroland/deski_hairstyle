import type { ComponentProps } from "react";
import { LoaderCircle, type LucideIcon } from "lucide-react";
import styles from "./button.module.css";

type ButtonProps = ComponentProps<"button"> & {
    variant?: "primary" | "secondary" | "danger";
    /** `lg` for standalone forms (login); `md` inside the dashboard; `sm` for row actions. */
    size?: "sm" | "md" | "lg";
    icon?: LucideIcon;
    isLoading?: boolean;
    fullWidth?: boolean;
};

export function Button({
    variant = "primary",
    size = "md",
    icon: Icon,
    isLoading = false,
    fullWidth = false,
    disabled,
    className,
    children,
    type = "button",
    ...buttonProps
}: ButtonProps) {
    const classes = [
        styles.button,
        styles[variant],
        styles[size],
        fullWidth ? styles.fullWidth : "",
        className ?? "",
    ]
        .filter(Boolean)
        .join(" ");
    const LeadingIcon = isLoading ? LoaderCircle : Icon;

    return (
        <button
            {...buttonProps}
            type={type}
            className={classes}
            disabled={disabled || isLoading}
            aria-busy={isLoading || undefined}
        >
            {LeadingIcon && (
                <LeadingIcon
                    className={isLoading ? styles.spinner : undefined}
                    size={size === "lg" ? 20 : size === "sm" ? 16 : 18}
                    strokeWidth={2}
                    aria-hidden
                />
            )}
            {children}
        </button>
    );
}
