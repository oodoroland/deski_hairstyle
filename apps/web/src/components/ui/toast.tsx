"use client";

import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import styles from "./toast.module.css";

type ToastKind = "success" | "error";
type Toast = { id: number; kind: ToastKind; title: string; description?: string | undefined };

/** Errors stay a little longer: they usually need reading. */
const DURATION_MS: Record<ToastKind, number> = { success: 4000, error: 7000 };
const MAX_VISIBLE = 3;

type ToastApi = {
    success: (title: string, description?: string) => void;
    error: (title: string, description?: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

/** Confirms that something happened (saved, deleted…). Announced by screen readers. */
export function useToast(): ToastApi {
    const api = useContext(ToastContext);
    if (!api) throw new Error("useToast must be used inside <ToastProvider>.");
    return api;
}

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const nextId = useRef(1);

    const dismiss = useCallback((id: number) => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
    }, []);

    const api = useMemo<ToastApi>(() => {
        const show = (kind: ToastKind) => (title: string, description?: string) => {
            const toast = { id: nextId.current++, kind, title, description };
            // Newest last; only the most recent few stay on screen.
            setToasts((current) => [...current, toast].slice(-MAX_VISIBLE));
        };
        return { success: show("success"), error: show("error") };
    }, []);

    return (
        <ToastContext.Provider value={api}>
            {children}
            <section aria-label="Notifications" className={styles.region}>
                <ol className={styles.list} aria-live="polite">
                    {toasts.map((toast) => (
                        <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
                    ))}
                </ol>
            </section>
        </ToastContext.Provider>
    );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const start = useCallback(() => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => onDismiss(toast.id), DURATION_MS[toast.kind]);
    }, [onDismiss, toast.id, toast.kind]);
    const pause = () => clearTimeout(timer.current);
    const Icon = toast.kind === "success" ? CircleCheck : CircleAlert;

    return (
        <li
            className={styles.toast}
            data-kind={toast.kind}
            ref={(node) => {
                // Start the timer once, when the toast appears; clean up when it leaves.
                if (node) start();
                else clearTimeout(timer.current);
            }}
            onMouseEnter={pause}
            onMouseLeave={start}
            onFocus={pause}
            onBlur={start}
        >
            <Icon className={styles.icon} size={20} strokeWidth={2} aria-hidden />
            <div className={styles.text}>
                <p className={styles.title}>{toast.title}</p>
                {toast.description && <p className={styles.description}>{toast.description}</p>}
            </div>
            <button
                type="button"
                className={styles.close}
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
            >
                <X size={16} aria-hidden />
            </button>
        </li>
    );
}
