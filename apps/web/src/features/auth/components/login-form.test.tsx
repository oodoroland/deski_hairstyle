import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-error";
import { LoginForm } from "./login-form";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const loginMock = vi.fn();
const getCurrentUserMock = vi.fn();
vi.mock("../auth-api", () => ({
    login: (...args: unknown[]) => loginMock(...args),
    getCurrentUser: (...args: unknown[]) => getCurrentUserMock(...args),
}));

function renderForm() {
    const user = userEvent.setup();
    render(<LoginForm redirectTo="/dashboard/orders" />);
    return {
        user,
        email: screen.getByLabelText("Email Address"),
        password: screen.getByLabelText("Password"),
        rememberMe: screen.getByRole("checkbox", { name: "Remember me" }),
        submit: screen.getByRole("button", { name: "Sign In" }),
    };
}

beforeEach(() => {
    replace.mockReset();
    loginMock.mockReset();
    getCurrentUserMock
        .mockReset()
        .mockRejectedValue(new ApiError(401, "UNAUTHENTICATED", "Authentication required."));
});

describe("LoginForm", () => {
    it("skips the form when the browser already has a valid session", async () => {
        getCurrentUserMock.mockResolvedValue({ user: { id: "1", email: "owner@deski.ng" } });
        renderForm();
        await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard/orders"));
    });

    it("stays on the form when there is no session", async () => {
        renderForm();
        await waitFor(() => expect(getCurrentUserMock).toHaveBeenCalled());
        expect(replace).not.toHaveBeenCalled();
    });

    it("sets autocomplete hints for password managers", () => {
        const { email, password } = renderForm();
        expect(email).toHaveAttribute("autocomplete", "username");
        expect(password).toHaveAttribute("autocomplete", "current-password");
        expect(password).toHaveAttribute("type", "password");
        // maxLength would silently truncate a pasted password and cause a confusing 401.
        expect(password).not.toHaveAttribute("maxlength");
    });

    it("rejects an oversized password with a message instead of truncating it", async () => {
        const { user, email, password, submit } = renderForm();
        await user.type(email, "owner@deski.ng");
        await user.click(password);
        await user.paste("x".repeat(257));
        await user.click(submit);

        expect(await screen.findByText("Password is too long.")).toBeInTheDocument();
        expect(loginMock).not.toHaveBeenCalled();
    });

    it("shows field errors and does not call the API when input is invalid", async () => {
        const { user, email, submit } = renderForm();
        await user.type(email, "not-an-email");
        await user.click(submit);

        expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
        expect(screen.getByText("Password is required.")).toBeInTheDocument();
        expect(email).toHaveAttribute("aria-invalid", "true");
        expect(email).toHaveAccessibleDescription("Enter a valid email address.");
        expect(loginMock).not.toHaveBeenCalled();
    });

    it("clears a field error once the user edits that field", async () => {
        const { user, password, submit } = renderForm();
        await user.click(submit);
        expect(screen.getByText("Password is required.")).toBeInTheDocument();

        await user.type(password, "a");
        expect(screen.queryByText("Password is required.")).not.toBeInTheDocument();
    });

    it("submits trimmed credentials and redirects on success", async () => {
        loginMock.mockResolvedValue({ message: "ok", user: { id: "1", email: "owner@deski.ng" } });
        const { user, email, password, rememberMe, submit } = renderForm();

        await user.type(email, "  Owner@Deski.NG ");
        await user.type(password, "correct horse battery");
        await user.click(rememberMe);
        await user.click(submit);

        await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard/orders"));
        expect(loginMock).toHaveBeenCalledWith({
            email: "Owner@Deski.NG", // case normalization is the API's job
            password: "correct horse battery",
            rememberMe: true,
        });
    });

    it("shows a generic error, clears the password and keeps the email on 401", async () => {
        loginMock.mockRejectedValue(new ApiError(401, "HTTP_ERROR", "Invalid email or password."));
        const { user, email, password, submit } = renderForm();

        await user.type(email, "owner@deski.ng");
        await user.type(password, "wrong");
        await user.click(submit);

        expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
        expect(password).toHaveValue("");
        expect(email).toHaveValue("owner@deski.ng");
        expect(replace).not.toHaveBeenCalled();
    });

    it("disables the form and ignores repeat submits while signing in", async () => {
        let resolveLogin: (value: unknown) => void = () => {};
        loginMock.mockReturnValue(new Promise((resolve) => (resolveLogin = resolve)));
        const { user, email, password, submit } = renderForm();

        await user.type(email, "owner@deski.ng");
        await user.type(password, "secret");
        await user.click(submit);

        const pending = screen.getByRole("button", { name: "Signing in…" });
        expect(pending).toBeDisabled();
        expect(pending).toHaveAttribute("aria-busy", "true");
        expect(email).toBeDisabled();
        await user.click(pending);
        expect(loginMock).toHaveBeenCalledTimes(1);

        resolveLogin({});
        await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    });

    it("toggles password visibility with an accessible button", async () => {
        const { user, password } = renderForm();
        const toggle = screen.getByRole("button", { name: "Show password" });

        await user.click(toggle);
        expect(password).toHaveAttribute("type", "text");
        expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );

        await user.click(screen.getByRole("button", { name: "Hide password" }));
        expect(password).toHaveAttribute("type", "password");
    });
});
