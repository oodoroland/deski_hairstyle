import { CircleAlert } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { LOOK_CHOICES, type ProductLook } from "../product-looks";
import styles from "./look-picker.module.css";

type LookPickerProps = {
    value: ProductLook[];
    onChange: (value: ProductLook[]) => void;
    error?: string | undefined;
};

/** Where the product shows in the shop: none, one or several sections. */
export function LookPicker({ value, onChange, error }: LookPickerProps) {
    const toggle = (look: ProductLook, checked: boolean) =>
        onChange(
            checked
                ? LOOK_CHOICES.map((c) => c.value).filter((v) => v === look || value.includes(v))
                : value.filter((v) => v !== look),
        );

    return (
        <fieldset className={styles.picker} aria-describedby="looks-hint">
            <legend className={styles.legend}>Show this wig under</legend>
            <div className={styles.choices}>
                {LOOK_CHOICES.map((choice) => (
                    <Checkbox
                        key={choice.value}
                        label={choice.label}
                        checked={value.includes(choice.value)}
                        onChange={(event) => toggle(choice.value, event.target.checked)}
                    />
                ))}
            </div>
            {error ? (
                <p id="looks-hint" className={styles.error}>
                    <CircleAlert size={16} aria-hidden />
                    {error}
                </p>
            ) : (
                // <p id="looks-hint" className={styles.hint}>
                //     Home page sections and shop filters. Choose all that fit, or none.
                // </p>""
                ""
            )}
        </fieldset>
    );
}
