import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/components/ui/confirm-dialog";
import { ToastProvider } from "@/components/ui/toast";

/** Renders with a fresh cache (no retries, so tests fail fast), toasts and confirm dialogs, as in the dashboard. */
export function renderWithQuery(ui: ReactElement) {
    const client = new QueryClient({
        defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    return render(
        <QueryClientProvider client={client}>
            <ToastProvider>
                <ConfirmProvider>{ui}</ConfirmProvider>
            </ToastProvider>
        </QueryClientProvider>,
    );
}
