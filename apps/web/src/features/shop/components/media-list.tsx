import { Play } from "lucide-react";
import { formatDuration } from "../format-duration";
import type { StyleMedia } from "../shop-schemas";
import { useImageLoaded } from "../use-image-loaded";
import styles from "./media-list.module.css";

type MediaListProps = {
    media: StyleMedia[];
    activeIndex: number;
    onChoose: (index: number) => void;
};

function title(item: StyleMedia, index: number): string {
    return item.label || `${item.kind === "VIDEO" ? "Video" : "Photo"} ${index + 1}`;
}

/** A tile's photo: it shimmers until the photo arrives, then fades in. */
function Thumb({ src }: { src: string }) {
    const { isLoaded, imgProps } = useImageLoaded(src);
    return (
        // oxlint-disable-next-line nextjs/no-img-element -- Cloudinary thumbnail
        <img src={src} alt="" decoding="async" data-loaded={isLoaded || undefined} {...imgProps} />
    );
}

/**
 * The style's photos and videos, titled by the owner (The hairline, The
 * texture...), as a row of tiles. Choosing one puts it on the stage. Hidden
 * when there is only one.
 */
export function MediaList({ media, activeIndex, onChoose }: MediaListProps) {
    if (media.length < 2) return null;
    return (
        <section className={styles.section} aria-labelledby="media-title">
            <h2 id="media-title" className={styles.title}>
                Explore this hair
            </h2>
            <ul className={styles.list}>
                {media.map((item, index) => {
                    const duration =
                        item.kind === "VIDEO" ? formatDuration(item.durationSec) : null;
                    return (
                        <li key={item.id}>
                            <button
                                type="button"
                                className={styles.item}
                                aria-current={index === activeIndex || undefined}
                                aria-label={`${title(item, index)}, ${item.kind === "VIDEO" ? `video${duration ? ` ${duration}` : ""}` : "photo"}`}
                                onClick={() => onChoose(index)}
                            >
                                <span className={styles.thumb}>
                                    <Thumb src={item.cardUrl} />
                                    {item.kind === "VIDEO" && (
                                        <span className={styles.play} aria-hidden>
                                            <Play size={14} fill="currentColor" />
                                        </span>
                                    )}
                                    {duration && (
                                        <span className={styles.duration} aria-hidden>
                                            {duration}
                                        </span>
                                    )}
                                </span>
                                <span className={styles.name} aria-hidden>
                                    {title(item, index)}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
