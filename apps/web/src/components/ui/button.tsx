import type { ComponentProps } from "react";
import { LoaderCircle, type LucideIcon } from "lucide-react";
import styles from "./button.module.css";

type ButtonProps = ComponentProps<"button"> & {
    variant?: "primary";
    icon?: LucideIcon;
    isLoading?: boolean;
    fullWidth?: boolean;
};

export function Button({
    variant = "primary",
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
                    size={20}
                    strokeWidth={2}
                    aria-hidden
                />
            )}
            {children}
        </button>
    );
}
