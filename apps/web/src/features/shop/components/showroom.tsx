"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useShop } from "../shop-context";
import { useShowroom, type ShowroomStart } from "../use-showroom";
import { BackToStyles } from "./back-to-styles";
import { MediaList } from "./media-list";
import { filterChoices, filterLabel } from "./style-filters";
import { StylePanel } from "./style-panel";
import { StyleDetails } from "./style-details";
import { StylePanelPlaceholder } from "./style-panel-placeholder";
import { StyleReviews } from "./style-reviews";
import { StyleStage } from "./style-stage";
import { StyleStrip } from "./style-strip";
import styles from "./showroom.module.css";

/**
 * A style's page, in the order a shopper decides: see the hair (stage, then
 * its photos and videos), the buy box, what the style is, real customers in
 * it, then more styles from the list it was opened from. On wide screens the
 * photos sit beside the buy box and "About this style", the photo growing to
 * the height of that column so neither side is left blank; customer looks and
 * more styles run full width below. Swiping, the arrows or the strip swap the
 * style in place; the address follows.
 */
export function Showroom({ start }: { start: ShowroomStart }) {
    const { shop } = useShop();
    const room = useShowroom(start);
    const stageRef = useRef<HTMLDivElement>(null);
    const [mediaPick, setMediaPick] = useState({ slug: "", index: 0 });
    const mediaIndex = mediaPick.slug === room.activeSlug ? mediaPick.index : 0;

    const choices = useMemo(() => filterChoices(shop), [shop]);
    const listName = filterLabel(choices, room.filter);

    const activeName = room.activeStyle?.name;
    useEffect(() => {
        if (activeName) document.title = `${activeName} · ${shop.name}`;
    }, [activeName, shop.name]);

    /** On phones the stage may be scrolled away; bring it back for the new choice. */
    const revealStage = () => {
        const stage = stageRef.current;
        if (!stage || stage.getBoundingClientRect().top >= 0) return;
        const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        stage.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    };
    const show = (slug: string) => {
        room.show(slug);
        revealStage();
    };

    return (
        <main className={styles.page}>
            <div className={styles.layout}>
                <div className={styles.back}>
                    <BackToStyles filter={room.filter} label={listName} />
                </div>

                {room.activeSlug && (
                    <>
                        <div className={styles.gallery}>
                            <div ref={stageRef} className={styles.stage}>
                                <StyleStage
                                    hairStyle={room.activeStyle}
                                    card={room.activeCard}
                                    mediaIndex={mediaIndex}
                                    position={room.position}
                                    onPrev={room.prevSlug ? () => show(room.prevSlug!) : null}
                                    onNext={room.nextSlug ? () => show(room.nextSlug!) : null}
                                />
                            </div>
                            {room.activeStyle && (
                                <div className={styles.media}>
                                    <MediaList
                                        media={room.activeStyle.media}
                                        activeIndex={mediaIndex}
                                        onChoose={(index) => {
                                            setMediaPick({ slug: room.activeStyle!.slug, index });
                                            revealStage();
                                        }}
                                    />
                                </div>
                            )}
                        </div>

                        <div className={styles.side}>
                            <div className={styles.panel}>
                                {room.activeStyle ? (
                                    <StylePanel
                                        key={room.activeStyle.slug}
                                        hairStyle={room.activeStyle}
                                    />
                                ) : (
                                    <StylePanelPlaceholder
                                        card={room.activeCard}
                                        failed={room.activeFailed}
                                        onRetry={room.retry}
                                    />
                                )}
                            </div>
                            {room.activeStyle && (
                                <div className={styles.details}>
                                    <StyleDetails
                                        key={room.activeStyle.slug}
                                        features={room.activeStyle.features}
                                        description={room.activeStyle.description}
                                    />
                                </div>
                            )}
                        </div>
                        {room.activeStyle && (
                            <div className={styles.reviews}>
                                <StyleReviews reviews={room.activeStyle.reviews} />
                            </div>
                        )}
                    </>
                )}
            </div>

            <div className={styles.strip}>
                <StyleStrip
                    title={room.filter.kind === "all" ? "More styles" : `More in ${listName}`}
                    list={room.list}
                    filter={room.filter}
                    activeSlug={room.activeSlug}
                    onPick={show}
                    onPrefetch={room.prefetch}
                    onRetry={room.retry}
                />
            </div>
        </main>
    );
}
