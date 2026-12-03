"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X, type LucideIcon } from "lucide-react";
import styles from "./modal.module.css";

export type ModalTone = "primary" | "warning" | "danger";

type ModalProps = {
    open: boolean;
    onClose: () => void;
    title: string;
    /** One or two sentences under the title, read out with it. */
    description?: ReactNode;
    icon?: LucideIcon;
    tone?: ModalTone;
    children?: ReactNode;
    /** Buttons, right-aligned; stacked full width on phones. */
    footer?: ReactNode;
};

/**
 * A modal on the native <dialog>: the browser traps focus, closes on Escape,
 * dims the page and keeps it inert. Rendered into <body>, so it is never
 * inside another form, and only while open. Focus returns to whatever opened
 * it. Mark the control that should have focus first with `data-autofocus`
 * (React's autoFocus does not reach the browser's own dialog focusing).
 */
export function Modal({ open, ...props }: ModalProps) {
    if (!open) return null;
    return createPortal(<OpenModal {...props} />, document.body);
}

function OpenModal({
    onClose,
    title,
    description,
    icon: Icon,
    tone = "primary",
    children,
    footer,
}: Omit<ModalProps, "open">) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const descriptionId = useId();

    useEffect(() => {
        const opener = document.activeElement as HTMLElement | null;
        const dialog = ref.current;
        dialog?.showModal();
        dialog?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
        return () => opener?.focus();
    }, []);

    return (
        <dialog
            ref={ref}
            className={styles.dialog}
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            onCancel={(event) => {
                event.preventDefault(); // Escape: let the owner decide, so state stays in step.
                onClose();
            }}
            // A click on the dimmed area lands on the dialog itself, outside the panel.
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
            // React events bubble through portals: keep this dialog's keys and
            // submits from reaching a form on the page behind it.
            onKeyDown={(event) => event.stopPropagation()}
            onSubmit={(event) => event.stopPropagation()}
        >
            <div className={styles.panel}>
                <div className={styles.header}>
                    {Icon && (
                        <span className={styles.icon} data-tone={tone} aria-hidden>
                            <Icon size={22} />
                        </span>
                    )}
                    <div className={styles.heading}>
                        <h2 id={titleId} className={styles.title}>
                            {title}
                        </h2>
                        {description && (
                            <div id={descriptionId} className={styles.description}>
                                {description}
                            </div>
                        )}
                    </div>
                    <button
                        type="button"
                        className={styles.close}
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <X size={20} aria-hidden />
                    </button>
                </div>
                {children && <div className={styles.body}>{children}</div>}
                {footer && <div className={styles.footer}>{footer}</div>}
            </div>
        </dialog>
    );
}
