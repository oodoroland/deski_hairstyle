"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { CircleHelp, TriangleAlert } from "lucide-react";
import { Button } from "./button";
import { Modal, type ModalTone } from "./modal";

export type ConfirmOptions = {
    title: string;
    /** What will happen, in plain words. */
    message?: ReactNode;
    /** Says the action, e.g. "Delete product", never just "OK". */
    confirmLabel: string;
    /** null: no cancel button, for a message that only needs "OK". */
    cancelLabel?: string | null;
    /** danger: destructive, red button. warning: allowed but worth a second look. */
    tone?: ModalTone;
};

type Confirm = (options: ConfirmOptions) => Promise<boolean>;
type Request = ConfirmOptions & { resolve: (confirmed: boolean) => void };

const ConfirmContext = createContext<Confirm | null>(null);

/**
 * In place of window.confirm:
 *   if (await confirm({ title: "Delete this?", confirmLabel: "Delete", tone: "danger" })) …
 * Resolves true on the confirm button, false on cancel, Escape, × or a click outside.
 */
export function useConfirm(): Confirm {
    const confirm = useContext(ConfirmContext);
    if (!confirm) throw new Error("useConfirm must be used inside <ConfirmProvider>.");
    return confirm;
}

/** One confirm dialog for the whole dashboard; a new request answers any open one with "no". */
export function ConfirmProvider({ children }: { children: ReactNode }) {
    const [request, setRequest] = useState<Request | null>(null);
    const current = useRef<Request | null>(null);

    const confirm = useCallback<Confirm>(
        (options) =>
            new Promise<boolean>((resolve) => {
                current.current?.resolve(false);
                current.current = { ...options, resolve };
                setRequest(current.current);
            }),
        [],
    );

    function answer(confirmed: boolean) {
        current.current?.resolve(confirmed);
        current.current = null;
        setRequest(null);
    }

    const tone = request?.tone ?? "primary";
    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            <Modal
                open={request !== null}
                onClose={() => answer(false)}
                title={request?.title ?? ""}
                description={request?.message}
                icon={tone === "primary" ? CircleHelp : TriangleAlert}
                tone={tone}
                footer={
                    <>
                        {/* The safe choice has focus, so Enter never destroys anything by accident. */}
                        {request?.cancelLabel !== null && (
                            <Button
                                variant="secondary"
                                onClick={() => answer(false)}
                                data-autofocus
                            >
                                {request?.cancelLabel ?? "Cancel"}
                            </Button>
                        )}
                        <Button
                            variant={tone === "danger" ? "danger" : "primary"}
                            onClick={() => answer(true)}
                            data-autofocus={request?.cancelLabel === null || undefined}
                        >
                            {request?.confirmLabel}
                        </Button>
                    </>
                }
            />
        </ConfirmContext.Provider>
    );
}
