"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import { formatDuration } from "../format-duration";
import type { Style, StyleCard } from "../shop-schemas";
import { useCanAutoplay } from "../use-can-autoplay";
import { useImageLoaded } from "../use-image-loaded";
import { StageActions } from "./stage-actions";
import { StageSpinner } from "./stage-spinner";
import { StageVideo } from "./stage-video";
import styles from "./style-stage.module.css";

type StyleStageProps = {
    /** Undefined while the style's details are on their way. */
    hairStyle: Style | undefined;
    /** The style's card from the list: its photo shows at once while details load. */
    card: StyleCard | undefined;
    mediaIndex: number;
    position: { index: number; total: number } | null;
    onPrev: (() => void) | null;
    onNext: (() => void) | null;
};

/** A swipe must travel this far, and mostly sideways, to change style. */
const SWIPE_PX = 48;

/**
 * The showroom's stage: one photo or video of the style shown. Swiping
 * sideways (or the arrows) moves to the previous or next style; the style's
 * other photos and videos are chosen from its panel.
 */
export function StyleStage(props: StyleStageProps) {
    const { hairStyle, card, mediaIndex, position, onPrev, onNext } = props;
    const stageRef = useRef<HTMLDivElement>(null);
    const swipeStart = useRef<{ x: number; y: number } | null>(null);
    const swiped = useRef(false);
    const [isOnScreen, setOnScreen] = useState(true);
    const canAutoplay = useCanAutoplay();

    // Videos stop while the shopper reads further down the page.
    useEffect(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const observer = new IntersectionObserver(
            ([entry]) => setOnScreen(!!entry?.isIntersecting),
            { threshold: 0.35 },
        );
        observer.observe(stage);
        return () => observer.disconnect();
    }, []);

    const onPointerDown = (event: PointerEvent) => {
        swiped.current = false;
        swipeStart.current =
            event.pointerType === "mouse" ? null : { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = (event: PointerEvent) => {
        const start = swipeStart.current;
        swipeStart.current = null;
        if (!start) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        swiped.current = true;
        (dx < 0 ? onNext : onPrev)?.();
    };

    const name = hairStyle?.name ?? card?.name ?? "";
    const item = hairStyle?.media[mediaIndex] ?? hairStyle?.media[0];
    const alt = item?.label ? `${name}: ${item.label}` : name;
    const duration = item?.kind === "VIDEO" ? formatDuration(item.durationSec) : null;
    const slug = hairStyle?.slug ?? card?.slug;
    const savedImage = hairStyle?.media[0]?.cardUrl ?? card?.imageUrl ?? null;
    // A blurred copy fills the frame: on wide screens around the whole photo, and
    // everywhere while the photo loads. The card size is small and usually
    // already in the browser (the strip, the tiles), so it shows at once.
    const backdrop = item ? item.cardUrl : card?.imageUrl;
    const photo = useImageLoaded(item?.kind === "IMAGE" ? item.url : null);
    const isLoading = !hairStyle || (item?.kind === "IMAGE" && !photo.isLoaded);

    let content;
    if (item?.kind === "VIDEO") {
        content = (
            <StageVideo
                key={`${slug}:${item.id}`}
                item={item}
                isActive={isOnScreen}
                canAutoplay={canAutoplay}
                alt={alt}
            />
        );
    } else if (item) {
        content = (
            // oxlint-disable-next-line nextjs/no-img-element -- Cloudinary sizes, compresses and watermarks it
            <img
                key={`${slug}:${item.id}`}
                className={styles.media}
                src={item.url}
                alt={alt}
                width={item.width}
                height={item.height}
                fetchPriority="high"
                {...photo.imgProps}
            />
        );
    } else if (hairStyle) {
        content = (
            <div className={styles.empty}>
                <ImageOff size={32} aria-hidden />
                <p>Photos coming soon</p>
            </div>
        );
    } else if (card?.imageUrl) {
        // oxlint-disable-next-line nextjs/no-img-element -- the card photo, already loaded in the strip
        content = <img key={card.slug} className={styles.media} src={card.imageUrl} alt={name} />;
    }

    return (
        <div
            ref={stageRef}
            className={styles.stage}
            aria-busy={isLoading || undefined}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (swipeStart.current = null)}
            onClickCapture={(event) => {
                // The tap that ends a swipe must not also play or pause the video.
                if (!swiped.current) return;
                swiped.current = false;
                event.preventDefault();
                event.stopPropagation();
            }}
        >
            {backdrop && (
                <div
                    key={backdrop}
                    className={styles.backdrop}
                    style={{ backgroundImage: `url("${backdrop}")` }}
                    aria-hidden
                />
            )}
            {/* Under the photo, so the photo covers it the moment it paints. */}
            {isLoading && <StageSpinner />}
            {content}

            {position && (
                <p className={styles.position}>
                    Style {position.index + 1} of {position.total}
                </p>
            )}

            <button
                type="button"
                className={`${styles.arrow} ${styles.prev}`}
                onClick={onPrev ?? undefined}
                disabled={!onPrev}
                aria-label="Previous style"
            >
                <ChevronLeft size={22} aria-hidden />
            </button>
            <button
                type="button"
                className={`${styles.arrow} ${styles.next}`}
                onClick={onNext ?? undefined}
                disabled={!onNext}
                aria-label="Next style"
            >
                <ChevronRight size={22} aria-hidden />
            </button>

            {slug && <StageActions style={{ slug, name, imageUrl: savedImage }} />}

            {/* The photo or video's own label, e.g. "The hairline". */}
            <div className={styles.caption}>
                {(item?.label || duration) && (
                    <p className={styles.label}>
                        {item?.label && <span>{item.label}</span>}
                        {duration && <span className={styles.duration}>{duration}</span>}
                    </p>
                )}
            </div>
        </div>
    );
}
