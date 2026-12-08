"use client";

import { useEffect, useRef } from "react";
import styles from "./brand-loader.module.css";

type BrandLoaderProps = {
    /** Read out by screen readers, e.g. "Checking your session"; not shown. */
    label: string;
};

/**
 * The player (light SVG build) and the animation, fetched in their own chunk
 * as soon as this module runs in the browser: a session check is short, and
 * waiting for the component to mount first meant the wait was often over
 * before the animation arrived.
 */
const player =
    typeof window === "undefined"
        ? undefined
        : Promise.all([
              import("lottie-web/build/player/lottie_light"),
              import("./deski-loader.json"),
          ]);

/** The shop's animated mark, for waits that take the whole screen. With reduced motion it holds still. */
export function BrandLoader({ label }: BrandLoaderProps) {
    const container = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let animation: { destroy: () => void } | undefined;
        let cancelled = false;
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        void player?.then(([{ default: lottie }, { default: animationData }]) => {
            if (cancelled || !container.current) return;
            const instance = lottie.loadAnimation({
                container: container.current,
                renderer: "svg",
                loop: !still,
                autoplay: !still,
                animationData,
            });
            if (still) instance.goToAndStop(0, true);
            animation = instance;
        });

        return () => {
            cancelled = true;
            animation?.destroy();
        };
    }, []);

    return (
        <main className={styles.page} aria-busy="true">
            <div role="status">
                <div ref={container} className={styles.animation} aria-hidden />
                <p className="visually-hidden">{label}</p>
            </div>
        </main>
    );
}
