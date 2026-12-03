import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// findBy/waitFor give up after 1 s by default, which a busy machine (e2e servers
// running alongside) can exceed. Passing tests are not slowed by a longer limit.
configure({ asyncUtilTimeout: 3000 });

// jsdom has <dialog> but not showModal/close; enough of them for components to open and close.
if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
        this.open = true;
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
        this.open = false;
    };
}

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});
