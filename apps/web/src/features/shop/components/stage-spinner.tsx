import { Loader2 } from "lucide-react";
import styles from "./style-stage.module.css";

/**
 * Over the stage while a photo or video is on its way. It fades in after a
 * moment, so a photo already in the browser's cache never flashes it.
 */
export function StageSpinner() {
    return (
        <span className={styles.spinner} role="status">
            <Loader2 size={26} aria-hidden />
            <span className="visually-hidden">Loading</span>
        </span>
    );
}
