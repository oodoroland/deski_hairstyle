"use client";

import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import type { StyleMedia } from "../shop-schemas";
import styles from "./style-stage.module.css";

type StageVideoProps = {
    item: StyleMedia;
    /** The slide in view, with the stage itself on screen. */
    isActive: boolean;
    canAutoplay: boolean;
    alt: string;
};

/**
 * A silent, looping video. Only the active one plays and loads; the others
 * show their still frame. A tap plays or pauses, and that choice is kept.
 */
export function StageVideo({ item, isActive, canAutoplay, alt }: StageVideoProps) {
    const ref = useRef<HTMLVideoElement>(null);
    const [wantsPlay, setWantsPlay] = useState<boolean | null>(null);
    const [isPlaying, setPlaying] = useState(false);
    const shouldPlay = isActive && (wantsPlay ?? canAutoplay);

    useEffect(() => {
        const video = ref.current;
        if (!video) return;
        // React sets `muted` as a property only after hydration; browsers block
        // unmuted autoplay, so make sure before playing.
        video.muted = true;
        if (shouldPlay) video.play().catch(() => setPlaying(false));
        else video.pause();
    }, [shouldPlay]);

    const toggle = () => setWantsPlay(!isPlaying);

    return (
        <>
            <video
                ref={ref}
                className={styles.media}
                src={item.url}
                poster={item.posterUrl ?? undefined}
                muted
                loop
                playsInline
                preload={isActive ? "auto" : "none"}
                aria-label={alt}
                onClick={toggle}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
            />
            {!isPlaying && (
                <button
                    type="button"
                    className={styles.play}
                    onClick={toggle}
                    aria-label="Play video"
                >
                    <Play size={28} fill="currentColor" aria-hidden />
                </button>
            )}
        </>
    );
}
