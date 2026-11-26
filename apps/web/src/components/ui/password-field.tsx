"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { TextField, type TextFieldProps } from "./text-field";
import styles from "./password-field.module.css";

type PasswordFieldProps = Omit<TextFieldProps, "type" | "trailing">;

export function PasswordField({ icon = Lock, ...props }: PasswordFieldProps) {
    const [isVisible, setIsVisible] = useState(false);
    const ToggleIcon = isVisible ? EyeOff : Eye;

    return (
        <TextField
            {...props}
            icon={icon}
            type={isVisible ? "text" : "password"}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            trailing={
                <button
                    type="button"
                    className={styles.toggle}
                    onClick={() => setIsVisible((visible) => !visible)}
                    aria-label={isVisible ? "Hide password" : "Show password"}
                    aria-pressed={isVisible}
                >
                    <ToggleIcon size={20} strokeWidth={1.75} aria-hidden />
                </button>
            }
        />
    );
}
