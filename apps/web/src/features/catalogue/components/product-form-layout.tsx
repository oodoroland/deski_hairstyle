"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Stepper, type Step } from "@/components/ui/stepper";
import styles from "./product-form-layout.module.css";

export type FormStep<Id extends string> = Step<Id> & { content: ReactNode };

type ProductFormLayoutProps<Id extends string> = {
    steps: FormStep<Id>[];
    current: Id;
    onStepChange: (id: Id) => void;
    /** Sticky on wide screens; below the steps on narrow ones. */
    aside: ReactNode;
    /** Fixed to the bottom of the screen on narrow screens (the main action). */
    mobileBar: ReactNode;
};

/**
 * Steps guide without locking. Every step stays mounted (hidden when not
 * current), so nothing typed is lost when moving between them.
 */
export function ProductFormLayout<Id extends string>(props: ProductFormLayoutProps<Id>) {
    const { steps, current, onStepChange } = props;
    const index = steps.findIndex((step) => step.id === current);
    const previous = steps[index - 1];
    const next = steps[index + 1];
    const topRef = useRef<HTMLDivElement>(null);
    const isFirstRender = useRef(true);

    // Show the start of the step the user just opened.
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        // Optional call: not every environment implements it (jsdom in tests does not).
        topRef.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });
    }, [current]);

    return (
        <div className={styles.layout}>
            <div className={styles.main} ref={topRef}>
                <Stepper steps={steps} current={current} onSelect={onStepChange} />
                {steps.map((step) => (
                    <section
                        key={step.id}
                        hidden={step.id !== current}
                        aria-label={step.label}
                        className={styles.panel}
                    >
                        {step.content}
                    </section>
                ))}
                <div className={styles.stepNav}>
                    {previous && (
                        <Button
                            variant="secondary"
                            icon={ArrowLeft}
                            onClick={() => onStepChange(previous.id)}
                        >
                            Back
                        </Button>
                    )}
                    {next && (
                        <Button
                            variant="secondary"
                            onClick={() => onStepChange(next.id)}
                            className={styles.next}
                        >
                            Next: {next.label}
                            <ArrowRight size={18} aria-hidden />
                        </Button>
                    )}
                </div>
            </div>
            <aside className={styles.aside}>{props.aside}</aside>
            <div className={styles.mobileBar}>{props.mobileBar}</div>
        </div>
    );
}
